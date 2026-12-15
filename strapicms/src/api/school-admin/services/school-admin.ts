import timetableEngine from './timetable-engine';
/**
 * school-admin service
 * Replicates all AdminService + AdminMaterialService logic from Spring Boot
 */

import { generateUserId } from '../utils/userId';

export default () => ({

  // ─── User Management ─────────────────────────────────────────────

  async getAllUsers(role?: string) {
    const filters: any = {};
    if (role) filters.schoolRole = role.toUpperCase();
    const users = await strapi.entityService.findMany('plugin::users-permissions.user' as any, {
      filters,
      fields: ['id', 'userId', 'username', 'email', 'firstName', 'lastName', 'schoolRole', 'birthDate',
        'birthCountry', 'birthCity', 'address', 'gender', 'phoneNumber', 'createdAt'] as any,
    }) as any[];
    if (role) {
      const target = role.toUpperCase();
      return (users || []).filter((u: any) => (u.schoolRole || '').toUpperCase() === target);
    }
    return users || [];
  },

  async createUser(data: any) {
    const rawName = (data.name || data.username || '').trim();
    const nameParts = rawName.split(/\s+/).filter(Boolean);
    const firstName = (data.firstName || nameParts[0] || 'X').trim();
    const lastName  = (data.lastName  || nameParts.slice(1).join(' ') || 'X').trim();

    const userId = data.userId || await generateUserId(firstName, lastName);

    const emailDomain = process.env.SCHOOL_EMAIL_DOMAIN || '2cscomplexes.com';
    const generatedEmail = `${String(userId).trim().toLowerCase()}@${emailDomain}`;

    const defaultRoles = await strapi.entityService.findMany('plugin::users-permissions.role' as any, {
      filters: { type: 'authenticated' },
    }) as any[];

    // Use the user's first and last name as the username in Strapi
    const fullName = [firstName !== 'X' ? firstName : '', lastName !== 'X' ? lastName : '']
      .filter(Boolean)
      .join(' ')
      .trim();
    const username = fullName || rawName || userId;
    const schoolRole = data.role || data.schoolRole || 'STUDENT';

    // Remove the frontend 'name' and 'role' fields to prevent DB conflict
    const cleanData = { ...data };
    delete cleanData.name;
    delete cleanData.role;

    // Provide plain-text password; Strapi's users-permissions beforeCreate hook hashes it automatically!
    return await strapi.entityService.create('plugin::users-permissions.user' as any, {
      data: {
        ...cleanData,
        email: generatedEmail,
        username,
        firstName,
        lastName,
        schoolRole,
        userId,
        password: data.password,
        provider: 'local',
        role: defaultRoles[0]?.id,
        confirmed: true,
      },
    });
  },

  async bulkCreateUsers(users: any[]) {
    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const u of users) {
      try {
        await this.createUser(u);
        imported++;
      } catch (e: any) {
        const label = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || 'User';
        errors.push(label + ': ' + e.message);
        skipped++;
      }
    }
    return { imported, skipped, errors };
  },

  async updateUser(id: number, data: any) {
    const cleanData = { ...data };
    if (data.name && !data.firstName && !data.lastName) {
      const parts = data.name.trim().split(/\s+/);
      cleanData.firstName = parts[0] || '';
      cleanData.lastName = parts.slice(1).join(' ') || '';
    }
    if (cleanData.firstName || cleanData.lastName) {
      const existingUser = await strapi.entityService.findOne('plugin::users-permissions.user' as any, id, {
        fields: ['firstName', 'lastName', 'userId', 'schoolRole'] as any,
      }) as any;
      const fn = (cleanData.firstName ?? existingUser?.firstName ?? '').trim();
      const ln = (cleanData.lastName ?? existingUser?.lastName ?? '').trim();
      const fullName = [fn !== 'X' ? fn : '', ln !== 'X' ? ln : ''].filter(Boolean).join(' ').trim();
      if (fullName) {
        cleanData.username = fullName;
      }
    } else {
      const username = data.name || data.username;
      if (username) cleanData.username = username;
    }
    const schoolRole = data.role || data.schoolRole;
    if (schoolRole) cleanData.schoolRole = schoolRole;
    
    delete cleanData.name;
    delete cleanData.role;

    // Strapi's beforeUpdate hook automatically hashes cleanData.password if present

    return strapi.entityService.update('plugin::users-permissions.user' as any, id, { data: cleanData });
  },

  async deleteUser(id: number) {
    return strapi.entityService.delete('plugin::users-permissions.user', id);
  },

  // ─── Class Management ─────────────────────────────────────────────

  async getAllClasses() {
    const classes = await strapi.entityService.findMany('api::school-class.school-class', {
      populate: ['teachers', 'students', 'academicYear'],
    }) as any[];

    let assignments: any[] = [];
    try {
      assignments = await (strapi.entityService.findMany as any)('api::teacher-assignment.teacher-assignment', {
        populate: ['teacher', 'classe', 'subjects'],
      }) as any[];
    } catch {
      assignments = [];
    }

    const byClass = new Map<number, any[]>();
    for (const a of assignments || []) {
      const cId = a.classe?.id;
      const tId = a.teacher?.id;
      if (!cId || !tId) continue;
      if (!byClass.has(cId)) byClass.set(cId, []);
      byClass.get(cId)!.push({
        id: a.id,
        teacherId: tId,
        teacherName: a.teacher?.firstName && a.teacher?.lastName
          ? `${a.teacher.firstName} ${a.teacher.lastName}`.trim()
          : (a.teacher?.username || a.teacher?.email || `Teacher #${tId}`),
        subjects: (a.subjects || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          code: s.code || null,
        })),
      });
    }

    return (classes || []).map((cls: any) => ({
      ...cls,
      teacherAssignments: byClass.get(cls.id) || [],
    }));
  },

  async getClassById(classId: number) {
    return (strapi.entityService.findOne as any)('api::school-class.school-class', classId, {
      populate: ['teachers', 'students', 'academicYear'],
    });
  },

  async getClassOverview(classId: number) {
    const cls = await (strapi.entityService.findOne as any)('api::school-class.school-class', classId, {
      populate: ['teachers', 'students', 'academicYear'],
    }) as any;
    if (!cls) return null;

    const timetableEntries = await (strapi.entityService.findMany as any)('api::timetable-entry.timetable-entry', {
      filters: { classe: { id: classId } },
      populate: ['subject', 'teacher', 'room', 'academicYear', 'semester'],
      sort: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    }) as any[];

    let teacherAssignments: any[] = [];
    try {
      teacherAssignments = await (strapi.entityService.findMany as any)('api::teacher-assignment.teacher-assignment', {
        filters: { classe: { id: classId } },
        populate: ['teacher', 'subjects'],
      }) as any[];
    } catch {
      teacherAssignments = [];
    }

    // Map teachers and their teaching courses in this class
    const teacherMap = new Map<number, any>();

    // 1. Add assigned teachers from class.teachers
    for (const t of (cls.teachers || [])) {
      const fullName = t.firstName && t.lastName
        ? `${t.firstName} ${t.lastName}`.trim()
        : (t.username || t.name || '');
      teacherMap.set(t.id, {
        id: t.id,
        username: fullName || t.username,
        name: fullName || t.username,
        userId: t.userId,
        email: t.email,
        phoneNumber: t.phoneNumber,
        gender: t.gender,
        subjects: [],
        sessionsCount: 0,
      });
    }

    // 2. Merge explicit teacher-assignment subjects for this class
    for (const assign of teacherAssignments) {
      if (!assign.teacher?.id) continue;
      let t = teacherMap.get(assign.teacher.id);
      if (!t) {
        const fullName = assign.teacher.firstName && assign.teacher.lastName
          ? `${assign.teacher.firstName} ${assign.teacher.lastName}`.trim()
          : (assign.teacher.username || assign.teacher.name || '');
        t = {
          id: assign.teacher.id,
          username: fullName || assign.teacher.username,
          name: fullName || assign.teacher.username,
          userId: assign.teacher.userId,
          email: assign.teacher.email,
          phoneNumber: assign.teacher.phoneNumber,
          gender: assign.teacher.gender,
          subjects: [],
          sessionsCount: 0,
        };
        teacherMap.set(assign.teacher.id, t);
      }
      for (const subj of (assign.subjects || [])) {
        if (subj?.id && !t.subjects.some((s: any) => s.id === subj.id)) {
          t.subjects.push({
            id: subj.id,
            name: subj.name,
            code: subj.code || null,
          });
        }
      }
    }

    // 3. Correlate with timetable entries to discover additional subjects taught & session count
    for (const entry of timetableEntries) {
      if (!entry.teacher?.id) continue;
      let t = teacherMap.get(entry.teacher.id);
      if (!t) {
        const fullName = entry.teacher.firstName && entry.teacher.lastName
          ? `${entry.teacher.firstName} ${entry.teacher.lastName}`.trim()
          : (entry.teacher.username || entry.teacher.name || '');
        t = {
          id: entry.teacher.id,
          username: fullName || entry.teacher.username,
          name: fullName || entry.teacher.username,
          userId: entry.teacher.userId,
          email: entry.teacher.email,
          phoneNumber: entry.teacher.phoneNumber,
          gender: entry.teacher.gender,
          subjects: [],
          sessionsCount: 0,
        };
        teacherMap.set(entry.teacher.id, t);
      }
      t.sessionsCount++;
      if (entry.subject?.id && !t.subjects.some((s: any) => s.id === entry.subject.id)) {
        t.subjects.push({
          id: entry.subject.id,
          name: entry.subject.name,
          code: entry.subject.code || null,
        });
      }
    }

    return {
      class: {
        id: cls.id,
        name: cls.name,
        grade: cls.grade,
        academicYear: cls.academicYear,
      },
      students: cls.students || [],
      teachers: Array.from(teacherMap.values()),
      timetable: timetableEntries,
    };
  },

  async createClass(data: any) {
    return strapi.entityService.create('api::school-class.school-class', { data });
  },

  async updateClass(id: number, data: any) {
    return strapi.entityService.update('api::school-class.school-class', id, { data });
  },

  async deleteClass(id: number) {
    return strapi.entityService.delete('api::school-class.school-class', id);
  },

  async assignTeacherToClass(teacherId: number, classId: number, subjectIds?: number[]) {
    const cls = await strapi.entityService.findOne('api::school-class.school-class', classId, {
      populate: ['teachers'],
    }) as any;
    const existingTeacherIds = (cls?.teachers || []).map((t: any) => t.id);
    const alreadyAssigned = existingTeacherIds.includes(Number(teacherId));
    if (!alreadyAssigned) {
      try {
        await strapi.entityService.update('api::school-class.school-class' as any, classId, {
          data: { teachers: [...existingTeacherIds, Number(teacherId)] as any },
        });
      } catch {
        const knex = strapi.db.connection;
        await knex('school_classes_teachers_lnk').insert({
          school_class_id: Number(classId),
          user_id: Number(teacherId),
        });
      }
    }

    // Upsert teacher-assignment record storing the courses taught by this teacher in this class
    let assignment: any = null;
    if (Array.isArray(subjectIds)) {
      const cleanSubjectIds = Array.from(new Set(subjectIds.map((id) => Number(id)).filter((id) => !isNaN(id))));
      try {
        const existingAssignments = await (strapi.entityService.findMany as any)('api::teacher-assignment.teacher-assignment', {
          filters: {
            teacher: { id: Number(teacherId) },
            classe: { id: Number(classId) },
          },
          populate: ['subjects'],
        }) as any[];

        if (existingAssignments && existingAssignments.length > 0) {
          assignment = await (strapi.entityService.update as any)('api::teacher-assignment.teacher-assignment', existingAssignments[0].id, {
            data: {
              subjects: cleanSubjectIds,
            },
            populate: ['subjects', 'classe', 'teacher'],
          });
        } else {
          assignment = await (strapi.entityService.create as any)('api::teacher-assignment.teacher-assignment', {
            data: {
              teacher: Number(teacherId),
              classe: Number(classId),
              subjects: cleanSubjectIds,
            },
            populate: ['subjects', 'classe', 'teacher'],
          });
        }
      } catch (err: any) {
        strapi.log.warn(`[assignTeacherToClass] Could not save teacher-assignment subjects: ${err?.message}`);
      }
    }

    return { alreadyAssigned, assignment };
  },

  async assignStudentToClass(studentId: number, classId: number) {
    const cls = await strapi.entityService.findOne('api::school-class.school-class', classId, {
      populate: ['students'],
    }) as any;
    const existingStudentIds = (cls?.students || []).map((s: any) => s.id);
    const alreadyAssigned = existingStudentIds.includes(Number(studentId));
    if (!alreadyAssigned) {
      try {
        await strapi.entityService.update('api::school-class.school-class' as any, classId, {
          data: { students: [...existingStudentIds, Number(studentId)] as any },
        });
      } catch {
        const knex = strapi.db.connection;
        await knex('school_classes_students_lnk').insert({
          school_class_id: Number(classId),
          user_id: Number(studentId),
        });
      }
    }
    return { alreadyAssigned };
  },

  async getClassesForStudent(studentId: number) {
    try {
      const allClasses = await strapi.entityService.findMany('api::school-class.school-class', {
        populate: ['teachers', 'students'],
      }) as any[];
      return (allClasses || []).filter((cls: any) =>
        (cls.students || []).some((s: any) => s.id === Number(studentId))
      );
    } catch {
      const knex = strapi.db.connection;
      const classRows = await knex('school_classes as sc')
        .join('school_classes_students_lnk as lnk', 'lnk.school_class_id', 'sc.id')
        .where('lnk.user_id', Number(studentId))
        .select('sc.id', 'sc.name', 'sc.grade');
      return classRows;
    }
  },

  async getClassesForTeacher(teacherId: number) {
    let teacherClasses: any[] = [];
    try {
      const allClasses = await strapi.entityService.findMany('api::school-class.school-class', {
        populate: ['teachers', 'students', 'academicYear'],
      }) as any[];
      teacherClasses = (allClasses || []).filter((cls: any) =>
        (cls.teachers || []).some((t: any) => t.id === Number(teacherId))
      );
    } catch {
      const knex = strapi.db.connection;
      teacherClasses = await knex('school_classes as sc')
        .join('school_classes_teachers_lnk as lnk', 'lnk.school_class_id', 'sc.id')
        .where('lnk.user_id', Number(teacherId))
        .select('sc.id', 'sc.name', 'sc.grade');
    }

    // Fetch explicit teacher-assignment records for this teacher
    let assignments: any[] = [];
    try {
      assignments = await (strapi.entityService.findMany as any)('api::teacher-assignment.teacher-assignment', {
        filters: { teacher: { id: Number(teacherId) } },
        populate: ['classe', 'subjects'],
      }) as any[];
    } catch {
      assignments = [];
    }

    // Also include any timetable subjects as supplementary fallback
    let ttEntries: any[] = [];
    try {
      ttEntries = await (strapi.entityService.findMany as any)('api::timetable-entry.timetable-entry', {
        filters: { teacher: { id: Number(teacherId) } },
        populate: ['classe', 'subject'],
      }) as any[];
    } catch {
      ttEntries = [];
    }

    const subjectsByClass = new Map<number, Array<{ id: number; name: string; code: string | null }>>();
    for (const a of assignments || []) {
      const cId = a.classe?.id;
      if (!cId) continue;
      if (!subjectsByClass.has(cId)) subjectsByClass.set(cId, []);
      const list = subjectsByClass.get(cId)!;
      for (const s of a.subjects || []) {
        if (s?.id && !list.some((x) => x.id === s.id)) {
          list.push({ id: s.id, name: s.name, code: s.code || null });
        }
      }
    }
    for (const tt of ttEntries || []) {
      const cId = tt.classe?.id;
      const s = tt.subject;
      if (!cId || !s?.id) continue;
      if (!subjectsByClass.has(cId)) subjectsByClass.set(cId, []);
      const list = subjectsByClass.get(cId)!;
      if (!list.some((x) => x.id === s.id)) {
        list.push({ id: s.id, name: s.name, code: s.code || null });
      }
    }

    return teacherClasses.map((cls: any) => ({
      ...cls,
      subjects: subjectsByClass.get(cls.id) || [],
    }));
  },

  async unassignTeacherFromClass(teacherId: number, classId: number) {
    try {
      const cls = await strapi.entityService.findOne('api::school-class.school-class', classId, {
        populate: ['teachers'],
      }) as any;
      if (cls && cls.teachers) {
        const remainingTeachers = cls.teachers
          .filter((t: any) => t.id !== Number(teacherId))
          .map((t: any) => t.id);
        await strapi.entityService.update('api::school-class.school-class' as any, classId, {
          data: { teachers: remainingTeachers as any },
        });
      }
    } catch {
      const knex = strapi.db.connection;
      await knex('school_classes_teachers_lnk')
        .where({ school_class_id: Number(classId), user_id: Number(teacherId) })
        .del();
    }

    // Remove matching teacher-assignment record(s) for this (teacher, class)
    try {
      const existingAssignments = await (strapi.entityService.findMany as any)('api::teacher-assignment.teacher-assignment', {
        filters: {
          teacher: { id: Number(teacherId) },
          classe: { id: Number(classId) },
        },
      }) as any[];
      await Promise.all(
        (existingAssignments || []).map((a: any) =>
          (strapi.entityService.delete as any)('api::teacher-assignment.teacher-assignment', a.id)
        )
      );
    } catch {
      // ignore if table not yet synced
    }
  },

  async unassignStudentFromClass(studentId: number, classId: number) {
    try {
      const cls = await strapi.entityService.findOne('api::school-class.school-class', classId, {
        populate: ['students'],
      }) as any;
      if (cls && cls.students) {
        const remainingStudents = cls.students
          .filter((s: any) => s.id !== Number(studentId))
          .map((s: any) => s.id);
        await strapi.entityService.update('api::school-class.school-class' as any, classId, {
          data: { students: remainingStudents as any },
        });
      }
    } catch {
      const knex = strapi.db.connection;
      await knex('school_classes_students_lnk')
        .where({ school_class_id: Number(classId), user_id: Number(studentId) })
        .del();
    }
  },

  // ─── Subject Management ───────────────────────────────────────────

  async getAllSubjects() {
    return strapi.entityService.findMany('api::subject.subject');
  },

  async createSubject(data: any) {
    return strapi.entityService.create('api::subject.subject', { data });
  },

  async updateSubject(id: number, data: any) {
    return strapi.entityService.update('api::subject.subject', id, { data });
  },

  async deleteSubject(id: number) {
    return strapi.entityService.delete('api::subject.subject', id);
  },

  // ─── Learning Materials ───────────────────────────────────────────

  async getAllMaterials() {
    const lmService = strapi.service('api::learning-material.learning-material') as any;
    const raw = (await (strapi.entityService.findMany as any)('api::learning-material.learning-material', {
      populate: ['classe', 'targetClasses', 'subject', 'uploadedBy', 'teacher', 'file'],
      sort: [{ createdAt: 'desc' }],
    })) as any[];
    return lmService.deduplicateAndSerialize(raw);
  },

  async createMaterial(data: any, user?: any) {
    const lmService = strapi.service('api::learning-material.learning-material') as any;
    const classIds = Array.isArray(data.classIds)
      ? data.classIds.map(Number).filter((n: number) => n > 0)
      : data.classe
        ? [Number(data.classe?.id || data.classe)]
        : [];
    const visibility = data.visibility === 'GENERAL' ? 'GENERAL' : classIds.length > 0 ? 'CLASS_SPECIFIC' : 'GENERAL';
    const payload: any = {
      title: data.title,
      description: data.description || '',
      category: data.category || 'COURSE_NOTES',
      visibility,
      fileUrl: data.fileUrl || null,
      fileName: data.fileName || null,
      fileSize: data.fileSize ? String(data.fileSize) : '0',
      fileType: data.fileType || null,
      pageCount: data.pageCount ? Number(data.pageCount) : null,
      classe: visibility === 'GENERAL' ? null : (classIds[0] || null),
      targetClasses: visibility === 'GENERAL' ? [] : classIds,
      subject: data.subject?.id || data.subjectId || data.subject || null,
      uploadedBy: user?.id || data.uploadedBy?.id || data.uploadedBy || null,
      teacher: visibility === 'GENERAL' ? null : (data.teacherId || data.teacher?.id || data.teacher || null),
      uploadedByAdminOnBehalf: Boolean(visibility !== 'GENERAL' && (data.teacherId || data.teacher)),
      isActive: true,
    };
    const created = await (strapi.entityService.create as any)('api::learning-material.learning-material', {
      data: payload,
      populate: ['classe', 'targetClasses', 'subject', 'uploadedBy', 'teacher', 'file'],
    });
    return lmService.serializeMaterial(created);
  },

  async deleteMaterial(id: number) {
    return strapi.entityService.delete('api::learning-material.learning-material', id);
  },

  async getMaterialAnalytics() {
    const lmService = strapi.service('api::learning-material.learning-material') as any;
    const [classes, rawMaterials] = await Promise.all([
      strapi.entityService.findMany('api::school-class.school-class', {
        sort: [{ name: 'asc' }],
      }) as Promise<any[]>,
      (strapi.entityService.findMany as any)('api::learning-material.learning-material', {
        populate: ['classe', 'targetClasses', 'subject', 'uploadedBy', 'teacher', 'file'],
      }) as Promise<any[]>,
    ]);

    const materials = lmService.deduplicateAndSerialize(rawMaterials);

    let generalCount = 0;
    let classSpecificCount = 0;
    let teacherUploadsCount = 0;
    let adminOnBehalfCount = 0;
    let totalDownloads = 0;
    let totalStorageBytes = 0;
    const teacherIds = new Set<number>();

    for (const m of materials) {
      if (m.visibility === 'GENERAL') generalCount++;
      else classSpecificCount++;

      if (m.uploadedBy?.schoolRole === 'TEACHER') {
        teacherUploadsCount++;
        if (m.uploadedBy.id) teacherIds.add(m.uploadedBy.id);
      }
      if (m.uploadedByAdminOnBehalf) {
        adminOnBehalfCount++;
        if (m.teacher?.id) teacherIds.add(m.teacher.id);
      } else if (m.teacher?.id) {
        teacherIds.add(m.teacher.id);
      }

      totalDownloads += Number(m.downloadCount || 0);
      totalStorageBytes += Number(m.fileSize || 0);
    }

    const byClass = (classes || []).map((c: any) => {
      const matched = materials.filter((m: any) =>
        (m.targetClasses || []).some((tc: any) => Number(tc.id) === Number(c.id))
      );
      return {
        classId: c.id,
        className: c.name,
        grade: c.grade || null,
        materialCount: matched.length,
        downloads: matched.reduce((sum: number, m: any) => sum + Number(m.downloadCount || 0), 0),
        totalBytes: matched.reduce((sum: number, m: any) => sum + Number(m.fileSize || 0), 0),
      };
    });

    return {
      totalMaterials: materials.length,
      generalCount,
      classSpecificCount,
      teacherUploadsCount,
      adminOnBehalfCount,
      totalDownloads,
      totalStorageBytes,
      activeTeachersCount: teacherIds.size,
      byClass,
    };
  },

  // ─── Timetable & Scheduling Management ──────────────────────────────

  async getAllTimetables(filters?: any) {
    const f: any = {};
    if (filters?.academicYearId) f.academicYear = { id: Number(filters.academicYearId) };
    if (filters?.semesterId) f.semester = { id: Number(filters.semesterId) };
    if (filters?.classId) f.classe = { id: Number(filters.classId) };
    if (filters?.teacherId) f.teacher = { id: Number(filters.teacherId) };
    if (filters?.roomId) f.room = { id: Number(filters.roomId) };
    if (filters?.status) f.status = filters.status;
    if (filters?.dayOfWeek) f.dayOfWeek = filters.dayOfWeek;

    return (strapi.entityService.findMany as any)('api::timetable-entry.timetable-entry', {
      filters: f,
      populate: ['classe', 'subject', 'teacher', 'room', 'academicYear', 'semester'],
      sort: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  },

  async createTimetable(data: any) {
    const { timetableEngine } = require('./timetable-engine');
    const allEntries = await (strapi.entityService.findMany as any)('api::timetable-entry.timetable-entry', {
      filters: { dayOfWeek: data.dayOfWeek },
      populate: ['classe', 'subject', 'teacher', 'room'],
    }) as any[];

    const classeId = data.classe?.id || (typeof data.classe === 'number' ? data.classe : (data.classId ? Number(data.classId) : null));
    const subjectId = data.subject?.id || (typeof data.subject === 'number' ? data.subject : (data.subjectId ? Number(data.subjectId) : null));
    const teacherId = data.teacher?.id || (typeof data.teacher === 'number' ? data.teacher : (data.teacherId ? Number(data.teacherId) : null));
    const roomId = data.room?.id || (typeof data.room === 'number' ? data.room : (data.roomId ? Number(data.roomId) : null));
    const academicYearId = data.academicYear?.id || (typeof data.academicYear === 'number' ? data.academicYear : (data.academicYearId ? Number(data.academicYearId) : null));
    const semesterId = data.semester?.id || (typeof data.semester === 'number' ? data.semester : (data.semesterId ? Number(data.semesterId) : null));

    const check = timetableEngine.detectConflicts({
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      classId: classeId,
      teacherId,
      roomId,
    }, allEntries);

    if (check.hasConflict && !data.overrideConflicts && !data.force) {
      const err: any = new Error('Conflit détecté');
      err.status = 409;
      err.conflicts = check.conflicts;
      throw err;
    }

    return (strapi.entityService.create as any)('api::timetable-entry.timetable-entry', {
      data: {
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        roomName: data.roomName || null,
        periodName: data.periodName || null,
        lessonType: data.lessonType || 'REGULAR',
        status: data.status || 'PUBLISHED',
        notes: data.notes || null,
        ...(classeId ? { classe: { connect: [{ id: classeId }] } } : {}),
        ...(subjectId ? { subject: { connect: [{ id: subjectId }] } } : {}),
        ...(teacherId ? { teacher: { connect: [{ id: teacherId }] } } : {}),
        ...(roomId ? { room: { connect: [{ id: roomId }] } } : {}),
        ...(academicYearId ? { academicYear: { connect: [{ id: academicYearId }] } } : {}),
        ...(semesterId ? { semester: { connect: [{ id: semesterId }] } } : {}),
      } as any,
      populate: ['classe', 'subject', 'teacher', 'room', 'academicYear', 'semester'],
    });
  },

  async updateTimetable(id: number, data: any) {
    const { timetableEngine } = require('./timetable-engine');
    const allEntries = await (strapi.entityService.findMany as any)('api::timetable-entry.timetable-entry', {
      filters: { dayOfWeek: data.dayOfWeek },
      populate: ['classe', 'subject', 'teacher', 'room'],
    }) as any[];

    const classeId = data.classe?.id || (typeof data.classe === 'number' ? data.classe : (data.classId ? Number(data.classId) : undefined));
    const subjectId = data.subject?.id || (typeof data.subject === 'number' ? data.subject : (data.subjectId ? Number(data.subjectId) : undefined));
    const teacherId = data.teacher?.id || (typeof data.teacher === 'number' ? data.teacher : (data.teacherId ? Number(data.teacherId) : undefined));
    const roomId = data.room?.id || (typeof data.room === 'number' ? data.room : (data.roomId ? Number(data.roomId) : undefined));
    const academicYearId = data.academicYear?.id || (typeof data.academicYear === 'number' ? data.academicYear : (data.academicYearId ? Number(data.academicYearId) : undefined));
    const semesterId = data.semester?.id || (typeof data.semester === 'number' ? data.semester : (data.semesterId ? Number(data.semesterId) : undefined));

    const check = timetableEngine.detectConflicts({
      id,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      classId: classeId,
      teacherId,
      roomId,
    }, allEntries, id);

    if (check.hasConflict && !data.overrideConflicts && !data.force) {
      const err: any = new Error('Conflit détecté');
      err.status = 409;
      err.conflicts = check.conflicts;
      throw err;
    }

    const payload: any = {
      ...(data.dayOfWeek ? { dayOfWeek: data.dayOfWeek } : {}),
      ...(data.startTime ? { startTime: data.startTime } : {}),
      ...(data.endTime ? { endTime: data.endTime } : {}),
      ...(data.roomName !== undefined ? { roomName: data.roomName } : {}),
      ...(data.periodName !== undefined ? { periodName: data.periodName } : {}),
      ...(data.lessonType !== undefined ? { lessonType: data.lessonType } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
    };

    if (classeId !== undefined) payload.classe = classeId ? { set: [{ id: classeId }] } : { set: [] };
    if (subjectId !== undefined) payload.subject = subjectId ? { set: [{ id: subjectId }] } : { set: [] };
    if (teacherId !== undefined) payload.teacher = teacherId ? { set: [{ id: teacherId }] } : { set: [] };
    if (roomId !== undefined) payload.room = roomId ? { set: [{ id: roomId }] } : { set: [] };
    if (academicYearId !== undefined) payload.academicYear = academicYearId ? { set: [{ id: academicYearId }] } : { set: [] };
    if (semesterId !== undefined) payload.semester = semesterId ? { set: [{ id: semesterId }] } : { set: [] };

    return (strapi.entityService.update as any)('api::timetable-entry.timetable-entry', id, {
      data: payload,
      populate: ['classe', 'subject', 'teacher', 'room', 'academicYear', 'semester'],
    });
  },

  async deleteTimetable(id: number) {
    return (strapi.entityService.delete as any)('api::timetable-entry.timetable-entry', id);
  },

  async validateTimetable(data: any) {
    const { timetableEngine } = require('./timetable-engine');
    const allEntries = await (strapi.entityService.findMany as any)('api::timetable-entry.timetable-entry', {
      filters: { dayOfWeek: data.dayOfWeek },
      populate: ['classe', 'subject', 'teacher', 'room'],
    }) as any[];

    return timetableEngine.detectConflicts(data, allEntries, data.id);
  },

  async auditTimetable(filters: any) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.auditTimetable(filters || {});
  },

  async duplicateDay(params: any) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.duplicateDay(params);
  },

  async duplicateClass(params: any) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.duplicateClass(params);
  },

  async duplicateTerm(params: any) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.duplicateTerm(params);
  },

  async publishTimetable(params: any) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.publishTimetable(params);
  },

  async bulkDeleteTimetable(params: any) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.bulkDelete(params);
  },

  async getTimetableAnalytics(academicYearId?: number, semesterId?: number) {
    const { timetableEngine } = require('./timetable-engine');
    return timetableEngine.getTimetableAnalytics(academicYearId, semesterId);
  },

  // ─── Room Management ───────────────────────────────────────────────

  async getAllRooms(filters?: any) {
    const f: any = {};
    if (filters?.isActive !== undefined) f.isActive = filters.isActive === 'true' || filters.isActive === true;
    if (filters?.roomType) f.roomType = filters.roomType;
    return (strapi.entityService.findMany as any)('api::school-room.school-room', {
      filters: f,
      sort: [{ name: 'asc' }],
    });
  },

  async createRoom(data: any) {
    return (strapi.entityService.create as any)('api::school-room.school-room', { data });
  },

  async updateRoom(id: number, data: any) {
    return (strapi.entityService.update as any)('api::school-room.school-room', id, { data });
  },

  async deleteRoom(id: number) {
    return (strapi.entityService.delete as any)('api::school-room.school-room', id);
  },

  // ─── Time Slot Management ──────────────────────────────────────────

  async getAllTimeSlots(academicYearId?: number) {
    const f: any = {};
    if (academicYearId) f.academicYear = { id: academicYearId };
    return (strapi.entityService.findMany as any)('api::time-slot.time-slot', {
      filters: f,
      sort: [{ order: 'asc' }, { startTime: 'asc' }],
    });
  },

  async createTimeSlot(data: any) {
    return (strapi.entityService.create as any)('api::time-slot.time-slot', { data });
  },

  async updateTimeSlot(id: number, data: any) {
    return (strapi.entityService.update as any)('api::time-slot.time-slot', id, { data });
  },

  async deleteTimeSlot(id: number) {
    return (strapi.entityService.delete as any)('api::time-slot.time-slot', id);
  },

  // ─── Exam Management ──────────────────────────────────────────────

  async getStudentsByClass(classId: number) {
    const cls = await (strapi.entityService.findOne as any)('api::school-class.school-class', classId, {
      populate: ['students'],
    }) as any;
    return cls?.students || [];
  },

  async getExams(filters: { teacherId?: number; classId?: number }) {
    const f: any = {};
    if (filters.teacherId) f.teacher = { id: filters.teacherId };
    if (filters.classId) f.classe = { id: filters.classId };
    return (strapi.entityService.findMany as any)('api::school-exam.school-exam', {
      filters: f,
      populate: ['classe', 'teacher', 'subject', 'academicYear', 'semesterRel', 'termRel', 'assessmentCategory'],
      sort: [{ date: 'desc' }, { id: 'desc' }],
    });
  },

  async lockAllExamsInSemester(semester: string) {
    const exams = await strapi.entityService.findMany('api::school-exam.school-exam', {
      filters: { semester },
    }) as any[];

    await Promise.all(exams.map((e) =>
      strapi.entityService.update('api::school-exam.school-exam', e.id, {
        data: { locked: true, closed: true },
      })
    ));
  },

  // ─── Results & GPA ────────────────────────────────────────────────

  async filterResultsForAdmin(studentQuery?: string, classId?: number) {
    const filters: any = {};
    if (classId) filters.exam = { classe: { id: classId } };

    const results = await (strapi.entityService.findMany as any)('api::exam-result.exam-result', {
      filters,
      populate: ['exam', 'exam.classe', 'exam.subject', 'exam.academicYear', 'student'],
      sort: [{ id: 'desc' }],
    }) as any[];

    if (studentQuery) {
      const q = studentQuery.toLowerCase();
      return results.filter((r) =>
        r.student?.username?.toLowerCase().includes(q) ||
        r.student?.email?.toLowerCase().includes(q) ||
        r.student?.userId?.toLowerCase().includes(q)
      );
    }
    return results;
  },

  async saveResult(data: any) {
    const examId = data.exam?.id || data.examId || data.exam;
    const studentId = data.student?.id || data.studentId || data.student;
    const exam = await (strapi.entityService.findOne as any)('api::school-exam.school-exam', examId) as any;

    const letterGrade = _computeAdminGrade20(data.marks, exam?.maxScore || 20);
    const payload = {
      ...data,
      exam: examId,
      student: studentId,
      letterGrade,
      status: data.status || 'SUBMITTED',
    };

    const existing = await (strapi.entityService.findMany as any)('api::exam-result.exam-result', {
      filters: { exam: { id: examId }, student: { id: studentId } },
    }) as any[];

    if (existing && existing.length > 0) {
      return (strapi.entityService.update as any)('api::exam-result.exam-result', existing[0].id, {
        data: payload,
      });
    }

    return (strapi.entityService.create as any)('api::exam-result.exam-result', {
      data: payload,
    });
  },

  async updateResult(resultId: number, data: any) {
    const examId = data.exam?.id || data.examId || data.exam;
    const studentId = data.student?.id || data.studentId || data.student;
    const letterGrade = data.marks !== undefined ? _computeAdminGrade20(data.marks, data.maxScore || 20) : undefined;
    const payload: any = {
      ...data,
      ...(examId ? { exam: examId } : {}),
      ...(studentId ? { student: studentId } : {}),
      ...(letterGrade ? { letterGrade } : {}),
    };
    return (strapi.entityService.update as any)('api::exam-result.exam-result', resultId, {
      data: payload,
    });
  },

  async deleteResult(resultId: number) {
    return (strapi.entityService.delete as any)('api::exam-result.exam-result', resultId);
  },

  async saveBulkResults(results: any[]) {
    return Promise.all(results.map(async (r) => {
      const examId = r.exam?.id || r.exam;
      const studentId = r.student?.id || r.student;
      const letterGrade = _computeAdminGrade20(r.marks, r.maxScore || 20);
      const payload = {
        ...r,
        exam: examId,
        student: studentId,
        letterGrade,
      };

      if (r.id) {
        return (strapi.entityService.update as any)('api::exam-result.exam-result', r.id, {
          data: payload,
        });
      }

      const existing = await (strapi.entityService.findMany as any)('api::exam-result.exam-result', {
        filters: { exam: { id: examId }, student: { id: studentId } },
      }) as any[];

      if (existing && existing.length > 0) {
        return (strapi.entityService.update as any)('api::exam-result.exam-result', existing[0].id, {
          data: payload,
        });
      }

      return (strapi.entityService.create as any)('api::exam-result.exam-result', {
        data: { ...payload, status: 'SUBMITTED' },
      });
    }));
  },

  async submitResults(resultIds: number[]) {
    return Promise.all(resultIds.map((id) =>
      (strapi.entityService.update as any)('api::exam-result.exam-result', id, {
        data: { status: 'SUBMITTED' },
      })
    ));
  },

  async calculateSemesterGPA(studentId: number, semester: string) {
    const results = await strapi.entityService.findMany('api::exam-result.exam-result', {
      filters: { student: { id: studentId }, exam: { semester }, status: 'SUBMITTED' },
      populate: ['exam'],
    }) as any[];

    if (!results.length) return { studentId, semester, gpa: 0, totalCredits: 0, results: [] };

    let totalWeightedMarks = 0;
    let totalWeight = 0;
    for (const r of results) {
      const weight = r.exam?.weight || 1;
      totalWeightedMarks += (r.marks || 0) * weight;
      totalWeight += weight;
    }

    const gpa = totalWeight > 0 ? (totalWeightedMarks / totalWeight / 25) : 0; // scale to 4.0

    return {
      studentId,
      semester,
      gpa: Math.min(4.0, parseFloat(gpa.toFixed(2))),
      totalCredits: totalWeight,
      results: results.map((r) => ({
        examId: r.exam?.id,
        examName: r.exam?.name,
        marks: r.marks,
        letterGrade: r.letterGrade,
        weight: r.exam?.weight,
      })),
    };
  },

  async lockSemesterResults(semester: string) {
    await this.lockAllExamsInSemester(semester);
    // Also mark all submitted results as graded
    const results = await strapi.entityService.findMany('api::exam-result.exam-result', {
      filters: { exam: { semester }, status: 'SUBMITTED' },
    }) as any[];

    await Promise.all(results.map((r) =>
      strapi.entityService.update('api::exam-result.exam-result', r.id, {
        data: { status: 'GRADED' },
      })
    ));
  },

  // ─── Summary Report ───────────────────────────────────────────────

  async getSummaryReport() {
    const [students, teachers, admins, classes, subjects, exams] = await Promise.all([
      strapi.entityService.findMany('plugin::users-permissions.user', {
        filters: { schoolRole: 'STUDENT' },
      }),
      strapi.entityService.findMany('plugin::users-permissions.user', {
        filters: { schoolRole: 'TEACHER' },
      }),
      strapi.entityService.findMany('plugin::users-permissions.user', {
        filters: { schoolRole: 'ADMIN' },
      }),
      strapi.entityService.findMany('api::school-class.school-class'),
      strapi.entityService.findMany('api::subject.subject'),
      strapi.entityService.findMany('api::school-exam.school-exam'),
    ]);

    return {
      totalStudents: (students as any[]).length,
      totalTeachers: (teachers as any[]).length,
      totalAdmins: (admins as any[]).length,
      totalClasses: (classes as any[]).length,
      totalSubjects: (subjects as any[]).length,
      totalExams: (exams as any[]).length,
    };
  },

  // ─── Profile & Password ───────────────────────────────────────────

  async updateProfile(userId: number, payload: Record<string, string>) {
    return strapi.entityService.update('plugin::users-permissions.user', userId, {
      data: {
        username: payload.name || payload.username,
        email: payload.email,
        birthDate: payload.birthDate,
        birthCountry: payload.birthCountry,
        birthCity: payload.birthCity,
        address: payload.address,
        gender: payload.gender as any,
        phoneNumber: payload.phoneNumber,
      },
    });
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await strapi.entityService.findOne('plugin::users-permissions.user', userId) as any;
    const isMatch = await strapi.plugin('users-permissions')
      .service('user').validatePassword(currentPassword, user.password);

    if (!isMatch) throw new Error('Current password is incorrect');

    const hashed = await strapi.plugin('users-permissions')
      .service('user').hashPassword({ password: newPassword });

    await strapi.entityService.update('plugin::users-permissions.user' as any, userId, {
      data: { password: hashed } as any,
    });
  },

  async getStudentTranscript(studentId: number, filters: {
    academicYearId?: number;
    classId?: number;
    semesterIds?: number[];
    termIds?: number[];
  }, saveToLedger: boolean = false) {
    // 1. Fetch Student details
    const student = await strapi.entityService.findOne('plugin::users-permissions.user' as any, studentId, {
      fields: ['id', 'userId', 'username', 'email', 'birthDate', 'phoneNumber'] as any,
      populate: ['enrolledClasses'] as any
    }) as any;
    if (!student) throw new Error('Student not found');

    // 2. Fetch School / Institutional Details (Contact Info + Navbar)
    let schoolInfo = { name: '2CS COMPLEXES', address: '', email: '', phone: '' };
    try {
      const contactInfo = await strapi.entityService.findMany('api::contact-info.contact-info' as any, {
        populate: ['phones', 'email'] as any
      }) as any;

      const realContact = Array.isArray(contactInfo) ? contactInfo[0] : contactInfo;
      if (realContact) {
        schoolInfo.address = realContact.address || '';
        schoolInfo.phone = realContact.phones?.[0]?.phones || '';
        schoolInfo.email = realContact.email?.[0]?.address || '';
      }

      const navbar = await strapi.entityService.findMany('api::navbar.navbar' as any) as any;
      const realNavbar = Array.isArray(navbar) ? navbar[0] : navbar;
      if (realNavbar) {
        schoolInfo.name = realNavbar.title || schoolInfo.name;
      }
    } catch (e) {
      // Ignore if not found, fall back
    }

    // 3. Query Exam Results
    const queryFilters: any = {
      student: { id: studentId }
    };

    const examFilters: any = {};
    if (filters.academicYearId) examFilters.academicYear = { id: filters.academicYearId };
    if (filters.classId) examFilters.classe = { id: filters.classId };
    if (filters.semesterIds && filters.semesterIds.length > 0) examFilters.semesterRel = { id: { $in: filters.semesterIds } };
    if (filters.termIds && filters.termIds.length > 0) examFilters.termRel = { id: { $in: filters.termIds } };

    if (Object.keys(examFilters).length > 0) {
      queryFilters.exam = examFilters;
    }

    let results = await strapi.entityService.findMany('api::exam-result.exam-result', {
      filters: queryFilters,
      populate: {
        exam: {
          populate: ['subject', 'classe', 'academicYear', 'semesterRel', 'termRel']
        }
      } as any
    }) as any[];

    // Fallback: If class filter was specified but yielded no results, query without class filter
    if ((!results || results.length === 0) && filters.classId) {
      const fallbackExamFilters = { ...examFilters };
      delete fallbackExamFilters.classe;
      const fallbackQueryFilters: any = { student: { id: studentId } };
      if (Object.keys(fallbackExamFilters).length > 0) {
        fallbackQueryFilters.exam = fallbackExamFilters;
      }
      results = await strapi.entityService.findMany('api::exam-result.exam-result', {
        filters: fallbackQueryFilters,
        populate: {
          exam: {
            populate: ['subject', 'classe', 'academicYear', 'semesterRel', 'termRel']
          }
        } as any
      }) as any[];
    }

    // 4. Map results to Guinea 20-point scale
    const scoreToGrade20 = (score: number) => {
      const s20 = score > 20 ? (score / 100) * 20 : score;
      if (s20 >= 18) return { letter: 'A+', remark: 'Excellent', decision: 'Admis(e) avec Félicitations' };
      if (s20 >= 16) return { letter: 'A',  remark: 'Très Bien',  decision: 'Admis(e) - Tableau d\'Honneur' };
      if (s20 >= 14) return { letter: 'B',  remark: 'Bien',       decision: 'Admis(e) - Encouragements' };
      if (s20 >= 12) return { letter: 'C',  remark: 'Assez Bien', decision: 'Admis(e)' };
      if (s20 >= 10) return { letter: 'D',  remark: 'Passable',   decision: 'Admis(e)' };
      if (s20 >= 8)  return { letter: 'E',  remark: 'Insuffisant', decision: 'Avertissement' };
      return { letter: 'F', remark: 'Faible', decision: 'Blâme / Échec' };
    };

    const transcriptResults = (results || []).map(r => {
      const rawVal = r.marks != null ? Number(r.marks) : (r.rawScore != null ? Number(r.rawScore) : null);
      const maxS = Number(r.maxScore || r.exam?.maxScore || 20);
      const score20 = rawVal != null ? (rawVal > 20 && maxS > 20 ? Math.round(((rawVal / maxS) * 20) * 100) / 100 : Math.round(rawVal * 100) / 100) : null;
      const gradeInfo = score20 != null ? scoreToGrade20(score20) : { letter: 'N/A', remark: '', decision: '' };
      return {
        id: r.id,
        examId: r.exam?.id,
        examName: r.exam?.name || 'Évaluation',
        subjectCode: r.exam?.subject?.code || 'N/A',
        subjectName: r.exam?.subject?.name || 'N/A',
        className: r.exam?.classe?.name || (student.enrolledClasses || []).map((c: any) => c.name).join(', ') || 'N/A',
        academicYear: r.exam?.academicYear?.name || r.exam?.academicYear?.year || 'N/A',
        semester: r.exam?.semesterRel?.name || r.exam?.semester || 'N/A',
        term: r.exam?.termRel?.name || r.exam?.term || 'N/A',
        marks: score20,
        marks20: score20,
        percentage: score20 != null ? Math.round((score20 / 20) * 100 * 100) / 100 : null,
        coefficient: 1,
        totalPoints: score20 != null ? score20 : 0,
        letterGrade: r.letterGrade || gradeInfo.letter,
        weight: Number(r.exam?.weight || 1),
        remarks: r.remarks || gradeInfo.remark,
        decision: gradeInfo.decision
      };
    });

    // 5. Calculate Average on 20
    let totalWeightedScore20 = 0;
    let totalWeight = 0;
    let totalScore20 = 0;
    let scoreCount = 0;

    for (const r of transcriptResults) {
      if (r.marks != null && !isNaN(r.marks)) {
        const w = r.weight > 0 ? r.weight : 1;
        totalWeightedScore20 += r.marks * w;
        totalWeight += w;
        totalScore20 += r.marks;
        scoreCount++;
      }
    }

    const averageScore = scoreCount > 0 ? parseFloat((totalScore20 / scoreCount).toFixed(2)) : 0;
    const weightedAverageScore = totalWeight > 0 ? parseFloat((totalWeightedScore20 / totalWeight).toFixed(2)) : 0;
    const gi = scoreToGrade20(weightedAverageScore);

    // Save/Update in DB dynamically ONLY if saveToLedger is true
    const sortedSemesterIds = (filters.semesterIds || []).slice().sort((a: number, b: number) => a - b).join(',');
    const sortedTermIds = (filters.termIds || []).slice().sort((a: number, b: number) => a - b).join(',');
    const crypto = require('crypto');
    const hashInput = `${studentId}-${filters.academicYearId || 'all'}-${filters.classId || 'all'}-${sortedSemesterIds}-${sortedTermIds}`;
    const hash = crypto.createHash('md5').update(hashInput).digest('hex').substring(0, 8).toUpperCase();
    const referenceNumber = `TR-${student.userId || student.id}-${hash}`;
    const generationDate = new Date().toISOString(); // ISO datetime
    const friendlyDate = new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });

    if (saveToLedger) {
      try {
        const existing = await strapi.entityService.findMany('api::transcript.transcript' as any, {
          filters: { referenceNumber }
        }) as any[];

        const transcriptPayload: any = {
          referenceNumber,
          generationDate,
          gpa: weightedAverageScore,
          averageScore: weightedAverageScore,
          student: studentId,
          academicYear: filters.academicYearId || null,
          class: filters.classId || null,
          semesters: filters.semesterIds || [],
          terms: filters.termIds || []
        };

        if (existing.length > 0) {
          await strapi.entityService.update('api::transcript.transcript' as any, existing[0].id, {
            data: transcriptPayload as any
          });
        } else {
          await strapi.entityService.create('api::transcript.transcript' as any, {
            data: transcriptPayload as any
          });
        }
      } catch (dbError) {
        strapi.log.error('Failed to save transcript to registry database:', dbError);
      }
    }

    const studentFullName = (student.firstName && student.lastName)
      ? `${student.firstName} ${student.lastName}`
      : (student.name || student.username || 'Élève');

    return {
      student: {
        id: student.id,
        userId: student.userId,
        name: studentFullName,
        username: student.username,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        birthDate: student.birthDate,
        phoneNumber: student.phoneNumber,
        classes: (student.enrolledClasses || []).map((c: any) => c.name)
      },
      school: schoolInfo,
      results: transcriptResults,
      summary: {
        averageScore,
        weightedAverageScore,
        annualAverage: weightedAverageScore,
        annualAverageDisplay: `${Number(weightedAverageScore || 0).toFixed(2)} / 20`,
        gpa: weightedAverageScore,
        annualGPA: weightedAverageScore,
        annualGrade: gi.letter,
        annualRemark: gi.remark,
        annualDecision: gi.decision,
        isPassing: weightedAverageScore >= 10.0,
        scale: 20,
        passingGrade: 10.0,
        totalSubjectsCount: scoreCount,
        totalSubjects: scoreCount
      },
      metadata: {
        referenceNumber,
        generationDate: friendlyDate,
        academicYears: Array.from(new Set(transcriptResults.map(r => r.academicYear))),
        semesters: Array.from(new Set(transcriptResults.map(r => r.semester))),
        terms: Array.from(new Set(transcriptResults.map(r => r.term)))
      }
    };
  },

  // ─── Attendance (Admin) ──────────────────────────────────────────────────

  async getAttendanceSessions({ classId, date }: { classId?: number; date?: string }) {
    const filters: any = {};
    if (classId) filters.classe = { id: classId };
    if (date)    filters.date = date;

    const sessions = await (strapi.entityService.findMany as any)('api::attendance-session.attendance-session', {
      filters,
      populate: ['classe', 'subject', 'records', 'records.student'],
      sort: [{ date: 'desc' }],
    }) as any[];

    return sessions.map((s) => {
      const records = s.records || [];
      const presentCount = records.filter((r: any) => r.status === 'PRESENT').length;
      const lateCount    = records.filter((r: any) => r.status === 'LATE').length;
      return {
        id:           s.id,
        date:         s.date,
        sessionTime:  s.sessionTime || null,
        createdAt:    s.createdAt || null,
        subjectId:    s.subject?.id || null,
        subjectName:  s.subject?.name || null,
        subjectCode:  s.subject?.code || null,
        notes:        s.notes || null,
        className:    s.classe?.name || 'N/A',
        classId:      s.classe?.id,
        totalCount:   records.length,
        presentCount,
        lateCount,
        absentCount:  records.filter((r: any) => r.status === 'ABSENT').length,
        excusedCount: records.filter((r: any) => r.status === 'EXCUSED' || r.status === 'SICK').length,
        attendanceRate: records.length > 0
          ? Math.round(((presentCount + lateCount) / records.length) * 100)
          : 0,
        records: records.map((r: any) => ({
          id:          r.id,
          studentId:   r.student?.id,
          studentName: (r.student?.firstName && r.student?.lastName)
            ? `${r.student.firstName} ${r.student.lastName}`.trim()
            : (r.student?.username || r.student?.name || 'Student'),
          userId:      r.student?.userId || null,
          status:      r.status,
        })),
      };
    });
  },

  async getAttendanceAnalytics() {
    const records = await strapi.entityService.findMany('api::attendance-record.attendance-record' as any, {
      populate: ['student', 'session', 'session.classe'],
    }) as any[];

    const totalRecords  = records.length;
    const presentCount  = records.filter((r: any) => r.status === 'PRESENT').length;
    const absentCount   = records.filter((r: any) => r.status === 'ABSENT').length;
    const lateCount     = records.filter((r: any) => r.status === 'LATE').length;
    const excusedCount  = records.filter((r: any) => r.status === 'EXCUSED' || r.status === 'SICK').length;
    const overallRate   = totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 100) : 0;

    // Per-class breakdown
    const classMap = new Map<string, { name: string; total: number; present: number; late: number }>();
    for (const r of records) {
      const clsName = r.session?.classe?.name || 'Unknown';
      if (!classMap.has(clsName)) classMap.set(clsName, { name: clsName, total: 0, present: 0, late: 0 });
      const entry = classMap.get(clsName)!;
      entry.total++;
      if (r.status === 'PRESENT') entry.present++;
      if (r.status === 'LATE') entry.late++;
    }

    return {
      totalRecords,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      overallRate,
      byClass: Array.from(classMap.values()).map(c => ({
        ...c,
        rate: c.total > 0 ? Math.round(((c.present + c.late) / c.total) * 100) : 0,
      })),
    };
  },

  async deleteAttendanceSession(sessionId: number) {
    // Cascade delete all records first
    const records = await strapi.entityService.findMany('api::attendance-record.attendance-record', {
      filters: { session: { id: sessionId } },
    }) as any[];
    await Promise.all(records.map((r: any) =>
      strapi.entityService.delete('api::attendance-record.attendance-record', r.id)
    ));
    return strapi.entityService.delete('api::attendance-session.attendance-session', sessionId);
  },

  // ─── Certificates ─────────────────────────────────────────────────────────

  async getAllCertificates() {
    const list = await strapi.entityService.findMany('api::certificate.certificate' as any, {
      sort: { createdAt: 'desc' },
      populate: ['recipientUser'],
    }) as any[];
    return (list || []).map((c: any) => ({
      ...c,
      status: (c.certStatus === 'Revoque' || c.status === 'Révoqué' || c.status === 'Revoque') ? 'Révoqué' : 'Valide',
      certStatus: (c.certStatus === 'Revoque' || c.status === 'Révoqué' || c.status === 'Revoque') ? 'Revoque' : 'Valide',
    }));
  },

  async createCertificate(data: any) {
    // Find recipientUser by userId string or id if provided
    let recipientUserId: number | undefined;
    if (data.recipientUserId) {
      const users = await strapi.entityService.findMany('plugin::users-permissions.user' as any, {
        filters: { id: data.recipientUserId } as any,
      }) as any[];
      if (users.length > 0) recipientUserId = users[0].id;
    }

    const created = await strapi.entityService.create('api::certificate.certificate' as any, {
      data: {
        serialNumber:     data.serialNumber,
        studentName:      data.studentName,
        studentUserId:    data.studentUserId,
        certificateType:  data.certificateType,
        programme:        data.programme,
        issueDate:        data.issueDate,
        verificationHash: data.verificationHash,
        certStatus:       'Valide',
        mention:          data.mention,
        gpa:              data.gpa,
        maxGpa:           data.maxGpa,
        totalCredits:     data.totalCredits,
        classRank:        data.classRank,
        className:        data.className,
        issuedByRole:     data.issuedByRole || 'ADMIN',
        note:             data.note,
        ...(recipientUserId ? { recipientUser: recipientUserId } : {}),
      } as any,
    }) as any;

    return {
      ...created,
      status: 'Valide',
      certStatus: 'Valide',
    };
  },

  async revokeCertificate(id: number) {
    const updated = await strapi.entityService.update('api::certificate.certificate' as any, id, {
      data: { certStatus: 'Revoque' } as any,
    }) as any;
    return {
      ...updated,
      status: 'Révoqué',
      certStatus: 'Revoque',
    };
  },

  async getCertificateTypes() {
    return strapi.entityService.findMany('api::certificate-type.certificate-type' as any, {
      sort: { displayOrder: 'asc', name: 'asc' },
    });
  },

  async getCertificateMentions() {
    return strapi.entityService.findMany('api::certificate-mention.certificate-mention' as any, {
      sort: { displayOrder: 'asc', name: 'asc' },
    });
  },

  async getMyCertificates(userId: number) {
    // 1. Fetch the user details
    const users = await strapi.entityService.findMany('plugin::users-permissions.user' as any, {
      filters: { id: userId } as any,
      fields: ['id', 'userId', 'firstName', 'lastName', 'username', 'schoolRole'] as any,
    }) as any[];
    if (!users.length) return [];
    const user = users[0];

    const targetUserIds: number[] = [user.id];
    const targetStudentUserIds: string[] = [
      (user.userId || '').toLowerCase(),
      (user.username || '').toLowerCase()
    ].filter(Boolean);
    const targetNames: string[] = [
      (user.firstName && user.lastName) ? (user.firstName + ' ' + user.lastName).toLowerCase() : '',
      (user.username || '').toLowerCase()
    ].filter(s => s.length > 2);

    // If PARENT, add all children from their family
    if (user.schoolRole === 'PARENT') {
      try {
        const families = await strapi.db.query('api::family.family').findMany({
          where: { parents: { id: user.id }, isActive: true },
          populate: ['students'],
        }) as any[];
        const children = families.flatMap((f: any) => f.students || []);
        for (const child of children) {
          if (child.id) targetUserIds.push(child.id);
          if (child.userId) targetStudentUserIds.push(child.userId.toLowerCase());
          if (child.username) targetStudentUserIds.push(child.username.toLowerCase());
          const childFullName = (child.firstName && child.lastName)
            ? (child.firstName + ' ' + child.lastName).toLowerCase()
            : (child.username || '').toLowerCase();
          if (childFullName && childFullName.length > 2) targetNames.push(childFullName);
        }
      } catch (err) {
        strapi.log.error('Failed to load parent family children:', err);
      }
    }

    // 2. Fetch all certificates with recipientUser
    const all = await strapi.entityService.findMany('api::certificate.certificate' as any, {
      sort: { createdAt: 'desc' },
      populate: ['recipientUser'],
    }) as any[];

    // 3. Filter and normalize status
    return (all || []).filter((c: any) => {
      const rId = c.recipientUser?.id;
      const cUserId = (c.studentUserId || '').toLowerCase();
      const cName = (c.studentName || '').toLowerCase();

      const matchesRecipient = rId ? targetUserIds.includes(rId) : false;
      const matchesUserId = targetStudentUserIds.some(uid => uid && (cUserId === uid || cUserId.includes(uid)));
      const matchesName = targetNames.some(name => name && (cName.includes(name) || name.includes(cName)));

      return matchesRecipient || matchesUserId || matchesName;
    }).map((c: any) => ({
      ...c,
      status: (c.certStatus === 'Revoque' || c.status === 'Révoqué' || c.status === 'Revoque') ? 'Révoqué' : 'Valide',
      certStatus: (c.certStatus === 'Revoque' || c.status === 'Révoqué' || c.status === 'Revoque') ? 'Revoque' : 'Valide',
    }));
  },

  // ─── Academic Years ─────────────────────────────────────────────────────────

  async getAllAcademicYears() {
    return (strapi.entityService.findMany as any)('api::academic-year.academic-year', {
      populate: ['semesters', 'classes'],
      sort: [{ createdAt: 'desc' }],
    });
  },

  async createAcademicYear(data: any) {
    if (data.isCurrent) {
      // Unset isCurrent for all other academic years if this one is current
      const allYears = await (strapi.entityService.findMany as any)('api::academic-year.academic-year', {
        filters: { isCurrent: true }
      }) as any[];
      for (const y of allYears) {
        await (strapi.entityService.update as any)('api::academic-year.academic-year', y.id, { data: { isCurrent: false } });
      }
    }
    return (strapi.entityService.create as any)('api::academic-year.academic-year', {
      data,
      populate: ['semesters', 'classes'],
    });
  },

  async updateAcademicYear(id: number, data: any) {
    if (data.isCurrent) {
      const allYears = await (strapi.entityService.findMany as any)('api::academic-year.academic-year', {
        filters: { isCurrent: true }
      }) as any[];
      for (const y of allYears) {
        if (y.id !== id) {
          await (strapi.entityService.update as any)('api::academic-year.academic-year', y.id, { data: { isCurrent: false } });
        }
      }
    }
    return (strapi.entityService.update as any)('api::academic-year.academic-year', id, {
      data,
      populate: ['semesters', 'classes'],
    });
  },

  async deleteAcademicYear(id: number) {
    return (strapi.entityService.delete as any)('api::academic-year.academic-year', id);
  },

});

function _computeAdminGrade20(marks: number, maxScore: number = 20): string {
  if (marks === null || marks === undefined || isNaN(marks)) return 'F';
  const num = Number(marks);
  const score20 = (num > 20 || maxScore > 20) ? (num / (maxScore || 100)) * 20 : num;
  if (score20 >= 18) return 'A+';
  if (score20 >= 16) return 'A';
  if (score20 >= 14) return 'B+';
  if (score20 >= 12) return 'B';
  if (score20 >= 10) return 'C';
  if (score20 >= 8) return 'D';
  return 'F';
}


