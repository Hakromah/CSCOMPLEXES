import { generateUserId } from './api/school-admin/utils/userId';

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   */
  register() {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   */
  async bootstrap({ strapi }: { strapi: any }) {
    // Attempt to automatically assign permissions to the Authenticated role
    try {
      const authRole = await strapi.db.query('plugin::users-permissions.role').findOne({
        where: { type: 'authenticated' },
      });

      if (authRole) {
        // Find all controllers for school-admin and school-auth
                const schoolAdminActions = [
          'getAllUsers', 'createUser', 'bulkCreateUsers', 'updateUser', 'deleteUser',
          'getAllClasses', 'createClass', 'updateClass', 'deleteClass', 'assignTeacher',
          'assignStudent', 'getClassesForStudent', 'getClassesForTeacher', 'unassignTeacher', 'unassignStudent',
          'getAllSubjects', 'createSubject',
          'updateSubject', 'deleteSubject', 'getAllMaterials', 'createMaterial', 'uploadMaterial', 'updateMaterial',
          'deleteMaterial', 'getMaterialAnalytics', 'getAllTimetables', 'createTimetable', 'updateTimetable', 'deleteTimetable',
          'validateTimetable', 'auditTimetable', 'duplicateDay', 'duplicateClass', 'duplicateTerm', 'publishTimetable', 'bulkDeleteTimetable', 'getTimetableAnalytics',
          'getAllRooms', 'createRoom', 'updateRoom', 'deleteRoom',
          'getAllTimeSlots', 'createTimeSlot', 'updateTimeSlot', 'deleteTimeSlot', 'getExams', 'lockSemesterExams', 'filterResults',
          'getSummaryReport', 'getSemesterGPA', 'finalizeSemester', 'updateProfile',
          'changePassword', 'generateTranscript', 'getStudentTranscriptsList', 'deleteTranscript',
          'generateTranscriptAuto', 'getAssessmentCategories', 'createAssessmentCategory', 'updateAssessmentCategory', 'deleteAssessmentCategory',
          'getAssessmentBlueprints', 'createAssessmentBlueprint', 'updateAssessmentBlueprint', 'deleteAssessmentBlueprint',
          'getGradingSchemes', 'createGradingScheme', 'updateGradingScheme', 'deleteGradingScheme',
          'getStudentAcademicResults', 'getClassAcademicResults', 'recalculateStudent', 'recalculateClass',
          'getDynamicGradebook', 'getAcademicPeriods', 'createAcademicPeriod', 'updateAcademicPeriod', 'deleteAcademicPeriod',
          'getAllParents', 'createParent', 'sendAdminNotification', 'broadcastAdminAnnouncement'
        ].map(act => `api::school-admin.school-admin.${act}`);
        
        const schoolAuthActions = [
          'logout', 'me'
        ].map(act => `api::school-auth.school-auth.${act}`);

                const schoolTeacherActions = [
          'getMyClasses', 'getStudentsByClass', 'getMyStudents', 'submitAttendance',
          'updateAttendance', 'getAttendanceHistory', 'createExam', 'getMyExams',
          'updateExam', 'deleteExam', 'toggleExamStatus', 'getGradebook',
          'saveBulkResults', 'createResult', 'updateResult', 'submitResults',
          'getResults', 'filterResults', 'submitMarks', 'getMyTimetable',
          'getAllSubjects', 'updateProfile', 'changePassword',
          'getTeacherMaterials', 'getMyClassesForMaterials', 'uploadTeacherMaterial', 'updateTeacherMaterial', 'deleteTeacherMaterial',
          'getStudentTranscriptsList', 'previewTranscript',
          'getDynamicGradebook', 'getAssessmentCategories', 'getAssessmentBlueprints', 'getGradingSchemes', 'getTeacherAcademicResults'
        ].map(act => `api::school-teacher.school-teacher.${act}`);

                const schoolStudentActions = [
          'getProfile', 'updateProfile', 'changePassword',
          'getMyClasses', 'getMyAttendance', 'getMyTimetable',
          'getMyExams', 'getMyResults', 'getAllMaterials', 'getMaterialsByClass',
          'getSemesterTranscript', 'getDashboardStats', 'previewTranscript', 'getStudentTranscriptsList',
          'getMyEvents', 'getCalendar', 'getAcademicResults'
        ].map(act => `api::school-student.school-student.${act}`);

        const schoolFinanceActions = [
          'getStats', 'recalculateSystem', 'getAuditLogs', 'createInvoice',
          'approveInvoice', 'rejectInvoice', 'createPayment', 'approvePayment',
          'rejectPayment', 'getStudentStatement', 'createSalaryRecord', 'approveSalaryRecord',
          'rejectSalaryRecord', 'createSalaryPayment', 'approveSalaryPayment', 'rejectSalaryPayment',
          'getFamilyStatement', 'getPaymentProviders'
        ].map(act => `api::school-finance.school-finance.${act}`);

        const semesterActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::semester.semester.${act}`);
        const termActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::term.term.${act}`);
        const academicYearActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::academic-year.academic-year.${act}`);
        const transcriptActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::transcript.transcript.${act}`);

        // Accounting Collections
        const studentInvoiceActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::student-invoice.student-invoice.${act}`);
        const studentPaymentActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::student-payment.student-payment.${act}`);
        const salaryRecordActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::salary-record.salary-record.${act}`);
        const salaryPaymentActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::salary-payment.salary-payment.${act}`);
        const financialStatementActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::financial-statement.financial-statement.${act}`);
        const receiptActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::receipt.receipt.${act}`);
        const accountingLogActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::accounting-log.accounting-log.${act}`);
        const paymentCategoryActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::payment-category.payment-category.${act}`);
        const financialReportActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::financial-report.financial-report.${act}`);

        // ─── Phase 3: New Collections ──────────────────────────────────
        const schoolParentActions = [
          'getProfile', 'updateProfile', 'changePassword',
          'getFamily', 'getChildren', 'getChildProfile',
          'getChildAttendance', 'getChildResults', 'getChildExams',
          'getChildTimetable', 'getChildMaterials', 'getChildTranscripts',
          'previewChildTranscript',
          'getFamilyFinance', 'getChildFinance', 'getChildInvoices',
          'getChildPayments', 'getCalendar', 'getDashboardStats'
        ].map(act => `api::school-parent.school-parent.${act}`);

        const schoolNotificationActions = [
          'getMyNotifications', 'markAsRead', 'markAllRead', 'getUnreadCount',
          'sendNotification', 'broadcastAnnouncement', 'deleteNotification'
        ].map(act => `api::school-notification.school-notification.${act}`);

        const schoolMessageActions = [
          'getInbox', 'getSent', 'getThread', 'sendMessage', 'replyToMessage',
          'markAsRead', 'deleteMessage', 'getUnreadCount'
        ].map(act => `api::school-message.school-message.${act}`);

        const behaviorRecordActions = [
          'findAll', 'findOne', 'create', 'update', 'remove',
          'getMyStudentsBehavior', 'getChildBehavior',
          'find', 'delete'
        ].map(act => `api::behavior-record.behavior-record.${act}`);

        const schoolEventActions = [
          'findAll', 'findOne', 'create', 'update', 'remove', 'findPublished',
          'find', 'delete'
        ].map(act => `api::school-event.school-event.${act}`);

        const transportAssignmentActions = [
          'findAll', 'findOne', 'create', 'update', 'remove',
          'getMyAssignments', 'getMyTransport', 'getChildTransport',
          'find', 'delete'
        ].map(act => `api::transport-assignment.transport-assignment.${act}`);

        const familyActions = [
          'findAll', 'findOne', 'create', 'update', 'remove',
          'addParent', 'removeParent', 'addStudent', 'removeStudent', 'getMyFamily',
          'find', 'delete'
        ].map(act => `api::family.family.${act}`);

        const parentStudentRelationActions = [
          'findAll', 'findOne', 'create', 'update', 'remove', 'findByParent',
          'find', 'delete'
        ].map(act => `api::parent-student-relation.parent-student-relation.${act}`);

        const calendarEventActions = [
          'findPublished', 'find', 'findOne'
        ].map(act => `api::school-event.school-event.${act}`);

        const paymentSettingActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::payment-setting.payment-setting.${act}`);
        const assessmentCategoryActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::assessment-category.assessment-category.${act}`);
        const gradingSchemeActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::grading-scheme.grading-scheme.${act}`);
        const assessmentBlueprintActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::assessment-blueprint.assessment-blueprint.${act}`);
        const academicResultActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::academic-result.academic-result.${act}`);
        const schoolRoomActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::school-room.school-room.${act}`);
        const timeSlotActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::time-slot.time-slot.${act}`);
        const timetableEntryActions = ['find', 'findOne', 'create', 'update', 'delete'].map(act => `api::timetable-entry.timetable-entry.${act}`);
        const learningMaterialActions = [
          'initUpload', 'uploadChunk', 'completeUpload', 'abortUpload',
          'createDownloadTicket', 'streamFile'
        ].map(act => `api::learning-material.learning-material.${act}`);
        const adminPrivateDocActions = [
          'list', 'stats', 'initUpload', 'uploadChunk', 'completeUpload',
          'abortUpload', 'updateDoc', 'deleteDoc', 'createTicket', 'streamFile'
        ].map(act => `api::admin-private-document.admin-private-document.${act}`);
        const publicAcademicAdminActions = [
          'listPublicAcademic', 'completeResourceUpload', 'completeCalendarUpload',
          'deletePublicResource', 'deletePublicCalendar'
        ].map(act => `api::academic-resource.academic-resource.${act}`);

        const allActions = [
          ...schoolAdminActions, 
          ...schoolAuthActions, 
          ...schoolTeacherActions, 
          ...schoolStudentActions,
          ...schoolFinanceActions,
          ...semesterActions,
          ...termActions,
          ...academicYearActions,
          ...transcriptActions,
          ...studentInvoiceActions,
          ...studentPaymentActions,
          ...salaryRecordActions,
          ...salaryPaymentActions,
          ...financialStatementActions,
          ...receiptActions,
          ...accountingLogActions,
          ...paymentCategoryActions,
          ...financialReportActions,
          // Phase 3 New
          ...schoolParentActions,
          ...schoolNotificationActions,
          ...schoolMessageActions,
          ...behaviorRecordActions,
          ...schoolEventActions,
          ...transportAssignmentActions,
          ...familyActions,
          ...parentStudentRelationActions,
          ...calendarEventActions,
          ...paymentSettingActions,
          ...assessmentCategoryActions,
          ...gradingSchemeActions,
          ...assessmentBlueprintActions,
          ...academicResultActions,
          ...schoolRoomActions,
          ...timeSlotActions,
          ...timetableEntryActions,
          ...learningMaterialActions,
          ...adminPrivateDocActions,
          ...publicAcademicAdminActions,
          'api::contact-message.contact-message.create',
          'api::newsletter-subscription.newsletter-subscription.create',
          'plugin::users-permissions.user.find',
          'plugin::users-permissions.user.findOne'
        ];

        for (const action of allActions) {
          const authPermission = await strapi.db.query('plugin::users-permissions.permission').findOne({
            where: { role: authRole.id, action },
          });

          if (!authPermission) {
            await strapi.db.query('plugin::users-permissions.permission').create({
              data: {
                role: authRole.id,
                action,
              },
            });
            strapi.log.info(`[ACL Matrix] Granted Authenticated access to ${action}`);
          }
        }
      }

      // Automatically assign public submission permissions for the Contact Form
      const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({
        where: { type: 'public' },
      });

      if (publicRole) {
        const publicActions = [
            'api::contact-message.contact-message.create',
            'api::newsletter-subscription.newsletter-subscription.create',
            // Academic public read access (used by the school's public website)
            'api::academic-program.academic-program.find',
            'api::academic-program.academic-program.findOne',
            'api::academic-section.academic-section.find',
            'api::academic-section.academic-section.findOne',
            'api::academic-resource.academic-resource.find',
            'api::academic-resource.academic-resource.findOne',
            'api::school-calendar.school-calendar.find',
            'api::school-calendar.school-calendar.findOne',
            'api::login-page.login-page.find',
            'api::login-page.login-page.findOne',
        ];
        
        for (const publicAction of publicActions) {
            const publicPermission = await strapi.db.query('plugin::users-permissions.permission').findOne({
            where: { role: publicRole.id, action: publicAction },
            });

            if (!publicPermission) {
            await strapi.db.query('plugin::users-permissions.permission').create({
                data: { role: publicRole.id, action: publicAction },
            });
            strapi.log.info(`[ACL Matrix] Granted Public access to ${publicAction}`);
            }
        }
      }

      // 1. Repair any existing users created manually from the dashboard who got stuck with a null provider
      await strapi.db.query('plugin::users-permissions.user').updateMany({
        where: { provider: null },
        data: { provider: 'local' },
      });

      // Data migration for existing exams and classes
      try {
        const exams = await strapi.entityService.findMany('api::school-exam.school-exam', {
          populate: ['academicYear', 'semesterRel', 'termRel', 'classe']
        }) as any[];

        for (const exam of exams) {
          let updatedData: any = {};
          let academicYearEntity: any = exam.academicYear;
          let semesterEntity: any = exam.semesterRel;
          let termEntity: any = exam.termRel;

          // Resolve Academic Year
          if (!academicYearEntity) {
            const name = "2025-2026";
            const existingYears = await strapi.entityService.findMany('api::academic-year.academic-year', {
              filters: { name }
            }) as any[];
            if (existingYears.length > 0) {
              academicYearEntity = existingYears[0];
            } else {
              academicYearEntity = await strapi.entityService.create('api::academic-year.academic-year', {
                data: { name }
              });
              strapi.log.info(`[Migration] Created Academic Year ${name}`);
            }
            updatedData.academicYear = academicYearEntity.id;
          }

          // Resolve Semester
          if (!semesterEntity && exam.semester) {
            const semName = exam.semester;
            const existingSemesters = await strapi.entityService.findMany('api::semester.semester', {
              filters: { name: semName, academicYear: academicYearEntity.id }
            }) as any[];
            if (existingSemesters.length > 0) {
              semesterEntity = existingSemesters[0];
            } else {
              semesterEntity = await strapi.entityService.create('api::semester.semester', {
                data: {
                  name: semName,
                  academicYear: academicYearEntity.id
                }
              });
              strapi.log.info(`[Migration] Created Semester ${semName}`);
            }
            updatedData.semesterRel = semesterEntity.id;
          }

          // Resolve Term
          if (!termEntity && exam.term) {
            const termName = exam.term;
            const existingTerms = await strapi.entityService.findMany('api::term.term', {
              filters: { name: termName, semester: semesterEntity?.id }
            }) as any[];
            if (existingTerms.length > 0) {
              termEntity = existingTerms[0];
            } else {
              termEntity = await strapi.entityService.create('api::term.term', {
                data: {
                  name: termName,
                  semester: semesterEntity?.id
                }
              });
              strapi.log.info(`[Migration] Created Term ${termName}`);
            }
            updatedData.termRel = termEntity.id;
          }

          if (Object.keys(updatedData).length > 0) {
            await strapi.entityService.update('api::school-exam.school-exam', exam.id, {
              data: updatedData
            });
            strapi.log.info(`[Migration] Updated Exam ${exam.id} with new relations`);
          }

          // Also migrate Class to Academic Year if needed
          if (exam.classe && academicYearEntity) {
            const classEntity = await strapi.entityService.findOne('api::school-class.school-class', exam.classe.id, {
              populate: ['academicYear']
            }) as any;
            if (classEntity && !classEntity.academicYear) {
              await strapi.entityService.update('api::school-class.school-class', classEntity.id, {
                data: { academicYear: academicYearEntity.id }
              });
              strapi.log.info(`[Migration] Linked Class ${classEntity.name} to Academic Year ${academicYearEntity.name}`);
            }
          }
        }
      } catch (migrationError) {
        strapi.log.error('Migration failed:', migrationError);
      }

      // Automatically bootstrap a default login-page entry if it doesn't exist
      try {
        const loginPageCount = await strapi.db.query('api::login-page.login-page').count();
        if (loginPageCount === 0) {
          await strapi.db.query('api::login-page.login-page').create({
            data: {
              title: 'Welcome To Login Portal',
              description: 'Connect to your dashboard',
              publishedAt: new Date(),
            }
          });
          strapi.log.info('[Bootstrap] Created default login page entry.');
        }
      } catch (e: any) {
        strapi.log.error(`[Bootstrap] Error creating default login page: ${e.message}`);
      }

      // Automatically bootstrap default payment-setting entry if none exists
      try {
        const paymentSettingCount = await strapi.db.query('api::payment-setting.payment-setting').count();
        if (paymentSettingCount === 0) {
          await strapi.db.query('api::payment-setting.payment-setting').create({
            data: {
              bankName: 'Banque Centrale / Vista Bank Guinée',
              accountHolder: '2CS COMPLEXE SCOLAIRE',
              rib: 'GN04 0001 2345 6789 0123 45',
              branchCode: '01001',
              swift: 'VISTGNCON',
              bankInstructions: 'Mentionnez impérativement le N° de Facture et votre ID Élève en référence de votre virement pour un rapprochement comptable immédiat.',
              isBankTransferActive: true,
              orangeMoneyMerchant: '#144*2*1*XXXXX#',
              orangeMoneyInstructions: 'Composez le code USSD ci-dessus pour effectuer le paiement direct sécurisé.',
              isOrangeMoneyActive: true,
              mtnMoMoCode: '*440*XXXXXX#',
              mtnMoMoInstructions: 'Paiement marchand via le code court MTN Mobile Money.',
              isMtnMoMoActive: true,
              cashierLocation: 'Bâtiment Administratif, RDC',
              cashierHours: 'Lundi au Vendredi: 08h00 — 16h00',
              isCashierActive: true,
              contactEmail: 'accounts@2cscomplexes.com',
              contactPhone: '+224 620 00 00 00',
              additionalNotes: 'Conservez précieusement vos reçus de versement pour tout contrôle administratif.'
            }
          });
          strapi.log.info('[Bootstrap] Created default payment settings entry.');
        }
      } catch (e: any) {
        strapi.log.warn(`[Bootstrap] Error seeding default payment settings: ${e.message}`);
      }

      // 2. Attach a permanent database lifecycle hook so future users always get:
      //    - provider = 'local'
      //    - structured userId (e.g. KB2600003)
      //    - username = "FirstName LastName"
      //    - email = "${userId.toLowerCase()}@2cscomplexes.com"
      const emailDomain = process.env.SCHOOL_EMAIL_DOMAIN || '2cscomplexes.com';
      const protectedSeedEmails = new Set(['admin@amfofana.com', '2cscomplexes@gmail.com']);

      strapi.db.lifecycles.subscribe({
        models: ['plugin::users-permissions.user'],
        async beforeCreate(event) {
          const data = event.params.data;
          if (!data.provider) {
            data.provider = 'local';
          }

          const rawName = String(data.name || data.username || '').trim();
          const nameParts = rawName.split(/\s+/).filter(Boolean);
          const firstName = String(data.firstName || nameParts[0] || 'X').trim();
          const lastName  = String(data.lastName  || nameParts.slice(1).join(' ') || 'X').trim();

          if (!data.firstName && firstName !== 'X') data.firstName = firstName;
          if (!data.lastName && lastName !== 'X') data.lastName = lastName;

          if (!data.userId) {
            data.userId = await generateUserId(firstName, lastName);
          }

          const fullName = [firstName !== 'X' ? firstName : '', lastName !== 'X' ? lastName : '']
            .filter(Boolean)
            .join(' ')
            .trim();
          if (fullName) {
            data.username = fullName;
          }

          const incomingEmail = String(data.email || '').trim().toLowerCase();
          if (data.userId && !protectedSeedEmails.has(incomingEmail)) {
            data.email = `${String(data.userId).trim().toLowerCase()}@${emailDomain}`;
          }
        },
        async beforeUpdate(event) {
          const data = event.params.data;
          if (!data) return;

          if (data.firstName !== undefined || data.lastName !== undefined || data.userId !== undefined) {
            const existing = event.params.where
              ? await strapi.db.query('plugin::users-permissions.user').findOne({
                  where: event.params.where,
                  select: ['id', 'firstName', 'lastName', 'userId', 'email'],
                })
              : null;

            const fn = String(data.firstName ?? existing?.firstName ?? '').trim();
            const ln = String(data.lastName ?? existing?.lastName ?? '').trim();
            const fullName = [fn && fn !== 'X' ? fn : '', ln && ln !== 'X' ? ln : '']
              .filter(Boolean)
              .join(' ')
              .trim();
            if (fullName) {
              data.username = fullName;
            }

            const uid = String(data.userId ?? existing?.userId ?? '').trim();
            const currentEmail = String(existing?.email || '').trim().toLowerCase();
            if (/^[A-Za-z]{2}\d{7}$/.test(uid) && !protectedSeedEmails.has(currentEmail)) {
              data.email = `${uid.toLowerCase()}@${emailDomain}`;
            }
          }
        },
      });

      // 3. Normalize existing structured users so username = "FirstName LastName"
      //    and email = "${userId.toLowerCase()}@2cscomplexes.com"
      try {
        const allUsers = await strapi.db.query('plugin::users-permissions.user').findMany({
          select: ['id', 'userId', 'username', 'email', 'firstName', 'lastName'],
        });
        for (const u of allUsers) {
          const currentEmail = String(u.email || '').trim().toLowerCase();
          if (protectedSeedEmails.has(currentEmail)) continue;

          const uid = String(u.userId || '').trim();
          if (!/^[A-Za-z]{2}\d{7}$/.test(uid)) continue;

          const fn = String(u.firstName || '').trim();
          const ln = String(u.lastName || '').trim();
          const expectedUsername = [fn && fn !== 'X' ? fn : '', ln && ln !== 'X' ? ln : '']
            .filter(Boolean)
            .join(' ')
            .trim();
          const expectedEmail = `${uid.toLowerCase()}@${emailDomain}`;

          const updatePayload: Record<string, string> = {};
          if (expectedUsername && u.username !== expectedUsername) {
            updatePayload.username = expectedUsername;
          }
          if (u.email !== expectedEmail) {
            updatePayload.email = expectedEmail;
          }

          if (Object.keys(updatePayload).length > 0) {
            await strapi.db.query('plugin::users-permissions.user').update({
              where: { id: u.id },
              data: updatePayload,
            });
            strapi.log.info(
              `[Bootstrap] Normalized user ${uid}: username="${updatePayload.username || u.username}", email="${updatePayload.email || u.email}"`
            );
          }
        }
      } catch (normErr: any) {
        strapi.log.warn(`[Bootstrap] Could not normalize existing user records: ${normErr.message}`);
      }

    } catch (e) {
      strapi.log.error('Failed to auto-assign role permissions. Ensure the database matches the v5 shape.', e);
    }
  },
};
