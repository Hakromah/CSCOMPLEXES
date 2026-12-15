import type { Schema, Struct } from '@strapi/strapi';

export interface AdminApiToken extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_api_tokens';
  info: {
    description: '';
    displayName: 'Api Token';
    name: 'Api Token';
    pluralName: 'api-tokens';
    singularName: 'api-token';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    accessKey: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }> &
      Schema.Attribute.DefaultTo<''>;
    encryptedKey: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    expiresAt: Schema.Attribute.DateTime;
    lastUsedAt: Schema.Attribute.DateTime;
    lifespan: Schema.Attribute.BigInteger;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<'oneToMany', 'admin::api-token'> &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    permissions: Schema.Attribute.Relation<
      'oneToMany',
      'admin::api-token-permission'
    >;
    publishedAt: Schema.Attribute.DateTime;
    type: Schema.Attribute.Enumeration<['read-only', 'full-access', 'custom']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'read-only'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface AdminApiTokenPermission extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_api_token_permissions';
  info: {
    description: '';
    displayName: 'API Token Permission';
    name: 'API Token Permission';
    pluralName: 'api-token-permissions';
    singularName: 'api-token-permission';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'admin::api-token-permission'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    token: Schema.Attribute.Relation<'manyToOne', 'admin::api-token'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface AdminPermission extends Struct.CollectionTypeSchema {
  collectionName: 'admin_permissions';
  info: {
    description: '';
    displayName: 'Permission';
    name: 'Permission';
    pluralName: 'permissions';
    singularName: 'permission';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    actionParameters: Schema.Attribute.JSON & Schema.Attribute.DefaultTo<{}>;
    conditions: Schema.Attribute.JSON & Schema.Attribute.DefaultTo<[]>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<'oneToMany', 'admin::permission'> &
      Schema.Attribute.Private;
    properties: Schema.Attribute.JSON & Schema.Attribute.DefaultTo<{}>;
    publishedAt: Schema.Attribute.DateTime;
    role: Schema.Attribute.Relation<'manyToOne', 'admin::role'>;
    subject: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface AdminRole extends Struct.CollectionTypeSchema {
  collectionName: 'admin_roles';
  info: {
    description: '';
    displayName: 'Role';
    name: 'Role';
    pluralName: 'roles';
    singularName: 'role';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    code: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<'oneToMany', 'admin::role'> &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    permissions: Schema.Attribute.Relation<'oneToMany', 'admin::permission'>;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    users: Schema.Attribute.Relation<'manyToMany', 'admin::user'>;
  };
}

export interface AdminSession extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_sessions';
  info: {
    description: 'Session Manager storage';
    displayName: 'Session';
    name: 'Session';
    pluralName: 'sessions';
    singularName: 'session';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
    i18n: {
      localized: false;
    };
  };
  attributes: {
    absoluteExpiresAt: Schema.Attribute.DateTime & Schema.Attribute.Private;
    childId: Schema.Attribute.String & Schema.Attribute.Private;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    deviceId: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Private;
    expiresAt: Schema.Attribute.DateTime &
      Schema.Attribute.Required &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<'oneToMany', 'admin::session'> &
      Schema.Attribute.Private;
    origin: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    sessionId: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Private &
      Schema.Attribute.Unique;
    status: Schema.Attribute.String & Schema.Attribute.Private;
    type: Schema.Attribute.String & Schema.Attribute.Private;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    userId: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Private;
  };
}

export interface AdminTransferToken extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_transfer_tokens';
  info: {
    description: '';
    displayName: 'Transfer Token';
    name: 'Transfer Token';
    pluralName: 'transfer-tokens';
    singularName: 'transfer-token';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    accessKey: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }> &
      Schema.Attribute.DefaultTo<''>;
    expiresAt: Schema.Attribute.DateTime;
    lastUsedAt: Schema.Attribute.DateTime;
    lifespan: Schema.Attribute.BigInteger;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'admin::transfer-token'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    permissions: Schema.Attribute.Relation<
      'oneToMany',
      'admin::transfer-token-permission'
    >;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface AdminTransferTokenPermission
  extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_transfer_token_permissions';
  info: {
    description: '';
    displayName: 'Transfer Token Permission';
    name: 'Transfer Token Permission';
    pluralName: 'transfer-token-permissions';
    singularName: 'transfer-token-permission';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'admin::transfer-token-permission'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    token: Schema.Attribute.Relation<'manyToOne', 'admin::transfer-token'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface AdminUser extends Struct.CollectionTypeSchema {
  collectionName: 'admin_users';
  info: {
    description: '';
    displayName: 'User';
    name: 'User';
    pluralName: 'users';
    singularName: 'user';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    blocked: Schema.Attribute.Boolean &
      Schema.Attribute.Private &
      Schema.Attribute.DefaultTo<false>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    email: Schema.Attribute.Email &
      Schema.Attribute.Required &
      Schema.Attribute.Private &
      Schema.Attribute.Unique &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    firstname: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    isActive: Schema.Attribute.Boolean &
      Schema.Attribute.Private &
      Schema.Attribute.DefaultTo<false>;
    lastname: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<'oneToMany', 'admin::user'> &
      Schema.Attribute.Private;
    password: Schema.Attribute.Password &
      Schema.Attribute.Private &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    preferedLanguage: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    registrationToken: Schema.Attribute.String & Schema.Attribute.Private;
    resetPasswordToken: Schema.Attribute.String & Schema.Attribute.Private;
    roles: Schema.Attribute.Relation<'manyToMany', 'admin::role'> &
      Schema.Attribute.Private;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    username: Schema.Attribute.String;
  };
}

export interface ApiAboutPageAboutPage extends Struct.SingleTypeSchema {
  collectionName: 'about_pages';
  info: {
    displayName: 'About Page';
    pluralName: 'about-pages';
    singularName: 'about-page';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    awards_text: Schema.Attribute.String;
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    history_body: Schema.Attribute.Text;
    history_image: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios'
    >;
    history_title: Schema.Attribute.String;
    home_description: Schema.Attribute.Text;
    home_heading: Schema.Attribute.String;
    home_image_1: Schema.Attribute.Media<'images'>;
    home_image_2: Schema.Attribute.Media<'images'>;
    home_stat: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::about-page.about-page'
    > &
      Schema.Attribute.Private;
    mis_text: Schema.Attribute.String;
    mission_text: Schema.Attribute.Text;
    principal_image: Schema.Attribute.Media<'images'>;
    principal_message: Schema.Attribute.Text;
    principal_name: Schema.Attribute.String;
    principal_role: Schema.Attribute.String;
    principal_text: Schema.Attribute.String;
    program_text: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    stat_awards: Schema.Attribute.String;
    stat_programs: Schema.Attribute.String;
    stat_students: Schema.Attribute.String;
    stat_years: Schema.Attribute.String;
    student_text: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    value_text: Schema.Attribute.String;
    values: Schema.Attribute.Component<'shared.values', true>;
    vis_text: Schema.Attribute.String;
    vision_text: Schema.Attribute.Text;
    year_text: Schema.Attribute.String;
  };
}

export interface ApiAcademicProgramAcademicProgram
  extends Struct.CollectionTypeSchema {
  collectionName: 'academic_programs';
  info: {
    displayName: 'Academic Program';
    pluralName: 'academic-programs';
    singularName: 'academic-program';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    academic_link: Schema.Attribute.Component<'shared.social-links', true>;
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    category: Schema.Attribute.Enumeration<
      [
        'Kindergarten',
        'Elementary',
        'Junior High',
        'Senior High',
        'Vocational Training',
      ]
    >;
    content_image: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    curriculum: Schema.Attribute.Component<'shared.curriculum-item', true>;
    description: Schema.Attribute.Text;
    description_text: Schema.Attribute.Text;
    header: Schema.Attribute.String;
    highlights: Schema.Attribute.Component<'shared.benefit', true>;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::academic-program.academic-program'
    > &
      Schema.Attribute.Private;
    mid_header: Schema.Attribute.String;
    middle_text: Schema.Attribute.String;
    prospectus_file: Schema.Attribute.Media<'files'>;
    publishedAt: Schema.Attribute.DateTime;
    slug: Schema.Attribute.UID<'title'> & Schema.Attribute.Required;
    sort_order: Schema.Attribute.Integer;
    stat_label_1: Schema.Attribute.String;
    stat_label_2: Schema.Attribute.String;
    stat_label_3: Schema.Attribute.String;
    stat_value_1: Schema.Attribute.String;
    stat_value_2: Schema.Attribute.String;
    stat_value_3: Schema.Attribute.String;
    subheader: Schema.Attribute.Text;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAcademicResourceAcademicResource
  extends Struct.CollectionTypeSchema {
  collectionName: 'academic_resources';
  info: {
    displayName: 'Academic Resource';
    pluralName: 'academic-resources';
    singularName: 'academic-resource';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    academicYear: Schema.Attribute.String;
    category: Schema.Attribute.Enumeration<
      [
        'TEXTBOOK',
        'SYLLABUS',
        'STUDY_GUIDE',
        'ADMISSION',
        'REGULATION',
        'FORM',
        'BROCHURE',
        'OTHER',
      ]
    > &
      Schema.Attribute.DefaultTo<'STUDY_GUIDE'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    file: Schema.Attribute.Media<'files' | 'images'>;
    level: Schema.Attribute.Enumeration<
      ['ALL_LEVELS', 'PRESCHOOL', 'ELEMENTARY', 'MIDDLE_SCHOOL', 'HIGH_SCHOOL']
    > &
      Schema.Attribute.DefaultTo<'ALL_LEVELS'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::academic-resource.academic-resource'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    pageCount: Schema.Attribute.Integer;
    publishedAt: Schema.Attribute.DateTime;
    sortOrder: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<0>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAcademicResultAcademicResult
  extends Struct.CollectionTypeSchema {
  collectionName: 'academic_results';
  info: {
    displayName: 'Academic Result';
    pluralName: 'academic-results';
    singularName: 'academic-result';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    blueprint: Schema.Attribute.Relation<
      'manyToOne',
      'api::assessment-blueprint.assessment-blueprint'
    >;
    calculatedAt: Schema.Attribute.DateTime;
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    credits: Schema.Attribute.Decimal & Schema.Attribute.DefaultTo<1>;
    gradePoint: Schema.Attribute.Decimal;
    letterGrade: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::academic-result.academic-result'
    > &
      Schema.Attribute.Private;
    percentage: Schema.Attribute.Decimal;
    publishedAt: Schema.Attribute.DateTime;
    remarks: Schema.Attribute.Text;
    scoreBreakdown: Schema.Attribute.JSON;
    semester: Schema.Attribute.Relation<'manyToOne', 'api::semester.semester'>;
    status: Schema.Attribute.Enumeration<
      ['DRAFT', 'CALCULATED', 'REVIEWED', 'APPROVED', 'PUBLISHED']
    > &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    subject: Schema.Attribute.Relation<'manyToOne', 'api::subject.subject'>;
    totalScore: Schema.Attribute.Decimal;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAcademicSectionAcademicSection
  extends Struct.CollectionTypeSchema {
  collectionName: 'academic_sections';
  info: {
    displayName: 'Academic Section';
    pluralName: 'academic-sections';
    singularName: 'academic-section';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    content: Schema.Attribute.Text;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    details: Schema.Attribute.Component<'shared.benefit', true>;
    header: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::academic-section.academic-section'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    section_id: Schema.Attribute.String;
    sort_order: Schema.Attribute.Integer;
    subheader: Schema.Attribute.Text;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAcademicYearAcademicYear
  extends Struct.CollectionTypeSchema {
  collectionName: 'academic_years';
  info: {
    displayName: 'Academic Year';
    pluralName: 'academic-years';
    singularName: 'academic-year';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    classes: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    endDate: Schema.Attribute.Date;
    exams: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-exam.school-exam'
    >;
    isCurrent: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::academic-year.academic-year'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    semesters: Schema.Attribute.Relation<'oneToMany', 'api::semester.semester'>;
    startDate: Schema.Attribute.Date;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAccountingLogAccountingLog
  extends Struct.CollectionTypeSchema {
  collectionName: 'accounting_logs';
  info: {
    displayName: 'AccountingLog';
    pluralName: 'accounting-logs';
    singularName: 'accounting-log';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    actionType: Schema.Attribute.String & Schema.Attribute.Required;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    entityId: Schema.Attribute.String & Schema.Attribute.Required;
    entityName: Schema.Attribute.String & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::accounting-log.accounting-log'
    > &
      Schema.Attribute.Private;
    newValues: Schema.Attribute.JSON;
    notes: Schema.Attribute.Text;
    performedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    previousValues: Schema.Attribute.JSON;
    publishedAt: Schema.Attribute.DateTime;
    timestamp: Schema.Attribute.DateTime & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAdminPrivateDocumentAdminPrivateDocument
  extends Struct.CollectionTypeSchema {
  collectionName: 'admin_private_documents';
  info: {
    displayName: 'Admin Private Document';
    pluralName: 'admin-private-documents';
    singularName: 'admin-private-document';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    confidentiality: Schema.Attribute.Enumeration<
      ['INTERNAL', 'CONFIDENTIAL', 'RESTRICTED']
    > &
      Schema.Attribute.DefaultTo<'CONFIDENTIAL'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    downloadCount: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<0>;
    fileName: Schema.Attribute.String & Schema.Attribute.Required;
    fileSize: Schema.Attribute.BigInteger & Schema.Attribute.DefaultTo<'0'>;
    fileType: Schema.Attribute.String;
    folder: Schema.Attribute.Enumeration<
      [
        'ADMINISTRATIVE',
        'LEGAL_MINISTRY',
        'FINANCE_BUDGET',
        'HR_STAFF',
        'CONFIDENTIAL_EXAMS',
        'STUDENT_RECORDS',
        'MEETINGS_REPORTS',
        'CONTRACTS',
        'OTHER',
      ]
    > &
      Schema.Attribute.DefaultTo<'ADMINISTRATIVE'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::admin-private-document.admin-private-document'
    > &
      Schema.Attribute.Private;
    pageCount: Schema.Attribute.Integer;
    publishedAt: Schema.Attribute.DateTime;
    referenceCode: Schema.Attribute.String;
    storedFileName: Schema.Attribute.String & Schema.Attribute.Required;
    tags: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    uploadedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
  };
}

export interface ApiAssessmentBlueprintAssessmentBlueprint
  extends Struct.CollectionTypeSchema {
  collectionName: 'assessment_blueprints';
  info: {
    displayName: 'Assessment Blueprint';
    pluralName: 'assessment-blueprints';
    singularName: 'assessment-blueprint';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    categoryWeights: Schema.Attribute.JSON;
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    gradingScheme: Schema.Attribute.Relation<
      'manyToOne',
      'api::grading-scheme.grading-scheme'
    >;
    isDefault: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::assessment-blueprint.assessment-blueprint'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    semester: Schema.Attribute.Relation<'manyToOne', 'api::semester.semester'>;
    subject: Schema.Attribute.Relation<'manyToOne', 'api::subject.subject'>;
    totalWeightTarget: Schema.Attribute.Integer &
      Schema.Attribute.DefaultTo<100>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAssessmentCategoryAssessmentCategory
  extends Struct.CollectionTypeSchema {
  collectionName: 'assessment_categories';
  info: {
    displayName: 'Assessment Category';
    pluralName: 'assessment-categories';
    singularName: 'assessment-category';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    code: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::assessment-category.assessment-category'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAttendanceRecordAttendanceRecord
  extends Struct.CollectionTypeSchema {
  collectionName: 'attendance_records';
  info: {
    displayName: 'Attendance Record';
    pluralName: 'attendance-records';
    singularName: 'attendance-record';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::attendance-record.attendance-record'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    session: Schema.Attribute.Relation<
      'manyToOne',
      'api::attendance-session.attendance-session'
    >;
    status: Schema.Attribute.Enumeration<
      ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'SICK']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'ABSENT'>;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiAttendanceSessionAttendanceSession
  extends Struct.CollectionTypeSchema {
  collectionName: 'attendance_sessions';
  info: {
    displayName: 'Attendance Session';
    pluralName: 'attendance-sessions';
    singularName: 'attendance-session';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    date: Schema.Attribute.Date & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::attendance-session.attendance-session'
    > &
      Schema.Attribute.Private;
    notes: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    records: Schema.Attribute.Relation<
      'oneToMany',
      'api::attendance-record.attendance-record'
    >;
    sessionTime: Schema.Attribute.String;
    subject: Schema.Attribute.Relation<'manyToOne', 'api::subject.subject'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiBehaviorRecordBehaviorRecord
  extends Struct.CollectionTypeSchema {
  collectionName: 'behavior_records';
  info: {
    displayName: 'BehaviorRecord';
    pluralName: 'behavior-records';
    singularName: 'behavior-record';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    attachmentUrl: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    date: Schema.Attribute.Date & Schema.Attribute.Required;
    description: Schema.Attribute.Text;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::behavior-record.behavior-record'
    > &
      Schema.Attribute.Private;
    notifyParent: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    parentNotified: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    publishedAt: Schema.Attribute.DateTime;
    recordedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    severity: Schema.Attribute.Enumeration<['LOW', 'MEDIUM', 'HIGH']>;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    type: Schema.Attribute.Enumeration<
      [
        'ACHIEVEMENT',
        'AWARD',
        'WARNING',
        'DISCIPLINE',
        'INCIDENT',
        'RECOGNITION',
        'OTHER',
      ]
    > &
      Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiBlogPostBlogPost extends Struct.CollectionTypeSchema {
  collectionName: 'blog_posts';
  info: {
    displayName: 'Blog Post';
    pluralName: 'blog-posts';
    singularName: 'blog-post';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    author: Schema.Attribute.String;
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    category: Schema.Attribute.Enumeration<
      [
        '\u00C9tudes',
        '\u00C9v\u00E9nements',
        'Sports',
        'Campus',
        'Actualit\u00E9s',
        'Annonces',
        "Bourses d'\u00E9tudes",
      ]
    >;
    content: Schema.Attribute.Blocks;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    date: Schema.Attribute.Date;
    excerpt: Schema.Attribute.Text;
    image: Schema.Attribute.Media<'images' | 'videos'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::blog-post.blog-post'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    slug: Schema.Attribute.UID<'title'>;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiCertificateMentionCertificateMention
  extends Struct.CollectionTypeSchema {
  collectionName: 'certificate_mentions';
  info: {
    description: "Mentions acad\u00E9miques disponibles pour les dipl\u00F4mes (configurable par l'administration)";
    displayName: 'Mention (Certificat)';
    pluralName: 'certificate-mentions';
    singularName: 'certificate-mention';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    displayOrder: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<0>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::certificate-mention.certificate-mention'
    > &
      Schema.Attribute.Private;
    minAverage: Schema.Attribute.Decimal;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiCertificateTypeCertificateType
  extends Struct.CollectionTypeSchema {
  collectionName: 'certificate_types';
  info: {
    description: "Liste des types de certificats disponibles (configurable par l'administration)";
    displayName: 'Type de Certificat';
    pluralName: 'certificate-types';
    singularName: 'certificate-type';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    defaultProgramme: Schema.Attribute.Text;
    displayOrder: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<0>;
    isGraduation: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::certificate-type.certificate-type'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiCertificateCertificate extends Struct.CollectionTypeSchema {
  collectionName: 'certificates';
  info: {
    description: 'Certificats et dipl\u00F4mes officiels \u00E9mis aux \u00E9l\u00E8ves, enseignants et personnels';
    displayName: 'Certificat';
    pluralName: 'certificates';
    singularName: 'certificate';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    certificateType: Schema.Attribute.String & Schema.Attribute.Required;
    certStatus: Schema.Attribute.Enumeration<['Valide', 'Revoque']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'Valide'>;
    className: Schema.Attribute.String;
    classRank: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    gpa: Schema.Attribute.Decimal;
    issueDate: Schema.Attribute.String;
    issuedByRole: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::certificate.certificate'
    > &
      Schema.Attribute.Private;
    maxGpa: Schema.Attribute.Decimal;
    mention: Schema.Attribute.String;
    note: Schema.Attribute.Text;
    programme: Schema.Attribute.Text;
    publishedAt: Schema.Attribute.DateTime;
    recipientUser: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    serialNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    studentName: Schema.Attribute.String & Schema.Attribute.Required;
    studentUserId: Schema.Attribute.String;
    totalCredits: Schema.Attribute.Integer;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    verificationHash: Schema.Attribute.String & Schema.Attribute.Unique;
  };
}

export interface ApiContactInfoContactInfo extends Struct.SingleTypeSchema {
  collectionName: 'contact_infos';
  info: {
    displayName: 'Contact Info';
    pluralName: 'contact-infos';
    singularName: 'contact-info';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    address: Schema.Attribute.Text;
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    connect_dis: Schema.Attribute.Text;
    connect_text: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    email: Schema.Attribute.Component<'shared.emails', true>;
    latitude: Schema.Attribute.Decimal;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::contact-info.contact-info'
    > &
      Schema.Attribute.Private;
    longitude: Schema.Attribute.Decimal;
    office_hours: Schema.Attribute.String;
    phones: Schema.Attribute.Component<'shared.phones', true>;
    publishedAt: Schema.Attribute.DateTime;
    social_links: Schema.Attribute.Component<'shared.social-links', true>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiContactMessageContactMessage
  extends Struct.CollectionTypeSchema {
  collectionName: 'contact_messages';
  info: {
    description: 'Messages submitted via the public contact form';
    displayName: 'Contact Message';
    pluralName: 'contact-messages';
    singularName: 'contact-message';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    email: Schema.Attribute.Email & Schema.Attribute.Required;
    firstName: Schema.Attribute.String & Schema.Attribute.Required;
    lastName: Schema.Attribute.String & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::contact-message.contact-message'
    > &
      Schema.Attribute.Private;
    message: Schema.Attribute.Text & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    read: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    subject: Schema.Attribute.String & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiDonationDonation extends Struct.CollectionTypeSchema {
  collectionName: 'donations';
  info: {
    displayName: 'Donation';
    pluralName: 'donations';
    singularName: 'donation';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    bank_details: Schema.Attribute.Component<'shared.bank-details', true>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    header: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::donation.donation'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiExamResultExamResult extends Struct.CollectionTypeSchema {
  collectionName: 'exam_results';
  info: {
    displayName: 'Exam Result';
    pluralName: 'exam-results';
    singularName: 'exam-result';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    enteredBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    exam: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-exam.school-exam'
    >;
    grade: Schema.Attribute.Enumeration<
      ['A', 'A_MINUS', 'B_PLUS', 'B', 'B_MINUS', 'C_PLUS', 'C', 'D', 'F']
    >;
    gradePoint: Schema.Attribute.Decimal;
    letterGrade: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::exam-result.exam-result'
    > &
      Schema.Attribute.Private;
    marks: Schema.Attribute.Decimal & Schema.Attribute.Required;
    maxScore: Schema.Attribute.Decimal;
    percentage: Schema.Attribute.Decimal;
    previousScore: Schema.Attribute.Decimal;
    publishedAt: Schema.Attribute.DateTime;
    rawScore: Schema.Attribute.Decimal;
    remarks: Schema.Attribute.String;
    scoreStatus: Schema.Attribute.Enumeration<
      ['NUMERIC', 'MISSING', 'ABSENT', 'EXCUSED', 'NOT_SUBMITTED']
    > &
      Schema.Attribute.DefaultTo<'NUMERIC'>;
    status: Schema.Attribute.Enumeration<['DRAFT', 'SUBMITTED', 'GRADED']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    weight: Schema.Attribute.Decimal;
    weightedScore: Schema.Attribute.Decimal;
  };
}

export interface ApiFamilyFamily extends Struct.CollectionTypeSchema {
  collectionName: 'families';
  info: {
    displayName: 'Family';
    pluralName: 'families';
    singularName: 'family';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    address: Schema.Attribute.Text;
    city: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    emergencyContact1Name: Schema.Attribute.String;
    emergencyContact1Phone: Schema.Attribute.String;
    emergencyContact1Relation: Schema.Attribute.String;
    emergencyContact2Name: Schema.Attribute.String;
    emergencyContact2Phone: Schema.Attribute.String;
    emergencyContact2Relation: Schema.Attribute.String;
    familyCode: Schema.Attribute.String & Schema.Attribute.Unique;
    familyName: Schema.Attribute.String & Schema.Attribute.Required;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::family.family'
    > &
      Schema.Attribute.Private;
    nationality: Schema.Attribute.String;
    notes: Schema.Attribute.Text;
    parents: Schema.Attribute.Relation<
      'manyToMany',
      'plugin::users-permissions.user'
    >;
    publishedAt: Schema.Attribute.DateTime;
    students: Schema.Attribute.Relation<
      'manyToMany',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiFinancialReportFinancialReport
  extends Struct.CollectionTypeSchema {
  collectionName: 'financial_reports';
  info: {
    displayName: 'FinancialReport';
    pluralName: 'financial-reports';
    singularName: 'financial-report';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    data: Schema.Attribute.JSON;
    generatedDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::financial-report.financial-report'
    > &
      Schema.Attribute.Private;
    netProfit: Schema.Attribute.Decimal & Schema.Attribute.Required;
    outstandingDebt: Schema.Attribute.Decimal & Schema.Attribute.Required;
    period: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    reportNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    reportType: Schema.Attribute.Enumeration<
      ['MONTHLY', 'YEARLY', 'REVENUE', 'DEBT']
    > &
      Schema.Attribute.Required;
    totalExpenses: Schema.Attribute.Decimal & Schema.Attribute.Required;
    totalRevenue: Schema.Attribute.Decimal & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiFinancialStatementFinancialStatement
  extends Struct.CollectionTypeSchema {
  collectionName: 'financial_statements';
  info: {
    displayName: 'FinancialStatement';
    pluralName: 'financial-statements';
    singularName: 'financial-statement';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    data: Schema.Attribute.JSON;
    generatedDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::financial-statement.financial-statement'
    > &
      Schema.Attribute.Private;
    outstandingBalance: Schema.Attribute.Decimal & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    statementNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    totalInvoiced: Schema.Attribute.Decimal & Schema.Attribute.Required;
    totalPaid: Schema.Attribute.Decimal & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiFooterFooter extends Struct.SingleTypeSchema {
  collectionName: 'footers';
  info: {
    displayName: 'Footer';
    pluralName: 'footers';
    singularName: 'footer';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    academic_link: Schema.Attribute.String;
    academics_links: Schema.Attribute.Component<'shared.footer-link', true>;
    address_text: Schema.Attribute.Text;
    all_right: Schema.Attribute.Text;
    contact_us: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    follow_us: Schema.Attribute.Text;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::footer.footer'
    > &
      Schema.Attribute.Private;
    logo: Schema.Attribute.Media<'images', true>;
    publishedAt: Schema.Attribute.DateTime;
    quick_link: Schema.Attribute.String;
    quick_links: Schema.Attribute.Component<'shared.footer-link', true>;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiGalleryItemGalleryItem extends Struct.CollectionTypeSchema {
  collectionName: 'gallery_items';
  info: {
    displayName: 'Gallery Item';
    pluralName: 'gallery-items';
    singularName: 'gallery-item';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    category: Schema.Attribute.Enumeration<
      [
        '\u00C9tudes',
        '\u00C9v\u00E9nements',
        'Sports',
        'Campus',
        'Actualit\u00E9s',
        'Annonces',
        "Bourses d'\u00E9tudes",
      ]
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::gallery-item.gallery-item'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    src: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    thumbnail: Schema.Attribute.Media<'videos'>;
    title: Schema.Attribute.String;
    type: Schema.Attribute.Enumeration<['image', 'video']>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiGradingSchemeGradingScheme
  extends Struct.CollectionTypeSchema {
  collectionName: 'grading_schemes';
  info: {
    displayName: 'Grading Scheme';
    pluralName: 'grading-schemes';
    singularName: 'grading-scheme';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    grades: Schema.Attribute.JSON;
    isDefault: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::grading-scheme.grading-scheme'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    passingScore: Schema.Attribute.Decimal & Schema.Attribute.DefaultTo<50>;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiHeroSlideHeroSlide extends Struct.CollectionTypeSchema {
  collectionName: 'hero_slides';
  info: {
    displayName: 'Hero Slide';
    pluralName: 'hero-slides';
    singularName: 'hero-slide';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    cta_primary_label: Schema.Attribute.Component<'shared.link-items', false>;
    cta_secondary_label: Schema.Attribute.Component<'shared.link-items', false>;
    description: Schema.Attribute.Text;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::hero-slide.hero-slide'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    sort_order: Schema.Attribute.Integer;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiLearningMaterialLearningMaterial
  extends Struct.CollectionTypeSchema {
  collectionName: 'learning_materials';
  info: {
    displayName: 'Learning Material';
    pluralName: 'learning-materials';
    singularName: 'learning-material';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    category: Schema.Attribute.Enumeration<
      [
        'COURSE_NOTES',
        'TEXTBOOK',
        'EXERCISE',
        'EXAM_PREP',
        'SYLLABUS',
        'ANNOUNCEMENT',
        'ADMINISTRATIVE',
        'OTHER',
      ]
    > &
      Schema.Attribute.DefaultTo<'COURSE_NOTES'>;
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    downloadCount: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<0>;
    file: Schema.Attribute.Media<'files' | 'images' | 'videos' | 'audios'>;
    fileName: Schema.Attribute.String;
    fileSize: Schema.Attribute.BigInteger & Schema.Attribute.DefaultTo<'0'>;
    fileType: Schema.Attribute.String;
    fileUrl: Schema.Attribute.String;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::learning-material.learning-material'
    > &
      Schema.Attribute.Private;
    pageCount: Schema.Attribute.Integer;
    publishedAt: Schema.Attribute.DateTime;
    subject: Schema.Attribute.Relation<'manyToOne', 'api::subject.subject'>;
    targetClasses: Schema.Attribute.Relation<
      'manyToMany',
      'api::school-class.school-class'
    >;
    teacher: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    uploadedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    uploadedByAdminOnBehalf: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    visibility: Schema.Attribute.Enumeration<['GENERAL', 'CLASS_SPECIFIC']> &
      Schema.Attribute.DefaultTo<'CLASS_SPECIFIC'>;
  };
}

export interface ApiLoginPageLoginPage extends Struct.SingleTypeSchema {
  collectionName: 'login_pages';
  info: {
    displayName: 'Login Page';
    pluralName: 'login-pages';
    singularName: 'login-page';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    background_image: Schema.Attribute.Media<'images'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::login-page.login-page'
    > &
      Schema.Attribute.Private;
    logo: Schema.Attribute.Media<'images'>;
    publishedAt: Schema.Attribute.DateTime;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiMapSettingMapSetting extends Struct.SingleTypeSchema {
  collectionName: 'map_settings';
  info: {
    description: 'Controls all map display settings for the contact page';
    displayName: 'Map Setting';
    pluralName: 'map-settings';
    singularName: 'map-setting';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    address_line: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    directions_label: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Obtenir l'itineraire">;
    google_maps_url: Schema.Attribute.Text;
    latitude: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<9.5375>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::map-setting.map-setting'
    > &
      Schema.Attribute.Private;
    longitude: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<-13.67733>;
    marker_pulse: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    popup_subtitle: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Conakry, Guinee'>;
    publishedAt: Schema.Attribute.DateTime;
    school_name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'Complex Scolaire'>;
    section_subtitle: Schema.Attribute.String;
    section_title: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Notre Localisation'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    zoom_level: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 20;
          min: 1;
        },
        number
      > &
      Schema.Attribute.DefaultTo<15>;
  };
}

export interface ApiNavbarNavbar extends Struct.SingleTypeSchema {
  collectionName: 'navbars';
  info: {
    displayName: 'Navbar';
    pluralName: 'navbars';
    singularName: 'navbar';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    establishment_date: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::navbar.navbar'
    > &
      Schema.Attribute.Private;
    logo: Schema.Attribute.Media<'images'>;
    nav_items: Schema.Attribute.Component<'shared.nav-item', true>;
    publishedAt: Schema.Attribute.DateTime;
    subtitle: Schema.Attribute.String;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiNewsPostNewsPost extends Struct.CollectionTypeSchema {
  collectionName: 'news_posts';
  info: {
    displayName: 'News Post';
    pluralName: 'news-posts';
    singularName: 'news-post';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    author: Schema.Attribute.String;
    category: Schema.Attribute.Enumeration<
      ['Event', 'Academics', 'Sports', 'Campus News', 'Announcements']
    >;
    content: Schema.Attribute.Blocks;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    date: Schema.Attribute.Date;
    excerpt: Schema.Attribute.String;
    image: Schema.Attribute.Media<'images'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::news-post.news-post'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiNewsletterSubscriptionNewsletterSubscription
  extends Struct.CollectionTypeSchema {
  collectionName: 'newsletter_subscriptions';
  info: {
    description: 'Email addresses from the footer subscribe form';
    displayName: 'Newsletter Subscription';
    pluralName: 'newsletter-subscriptions';
    singularName: 'newsletter-subscription';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    email: Schema.Attribute.Email &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::newsletter-subscription.newsletter-subscription'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiOpportunityOpportunity extends Struct.CollectionTypeSchema {
  collectionName: 'opportunities';
  info: {
    displayName: 'Opportunity';
    pluralName: 'opportunities';
    singularName: 'opportunity';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    admission_req: Schema.Attribute.String;
    apply_now: Schema.Attribute.Component<'shared.social-links', false>;
    benefits: Schema.Attribute.Component<'shared.benefit', true>;
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    by_applying: Schema.Attribute.Text;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    date_number: Schema.Attribute.String;
    deadline: Schema.Attribute.String;
    description: Schema.Attribute.Text;
    details_intro: Schema.Attribute.Text;
    dont_miss: Schema.Attribute.Text;
    header: Schema.Attribute.Text;
    how_to_apply: Schema.Attribute.Text;
    image: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios',
      true
    >;
    index: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::opportunity.opportunity'
    > &
      Schema.Attribute.Private;
    overview_text: Schema.Attribute.String;
    published_date: Schema.Attribute.Date;
    publishedAt: Schema.Attribute.DateTime;
    ready_to_apply: Schema.Attribute.String;
    requirements: Schema.Attribute.Component<'shared.benefit', true>;
    slug: Schema.Attribute.UID<'title'>;
    subheader: Schema.Attribute.Text;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiParentStudentRelationParentStudentRelation
  extends Struct.CollectionTypeSchema {
  collectionName: 'parent_student_relations';
  info: {
    displayName: 'ParentStudentRelation';
    pluralName: 'parent-student-relations';
    singularName: 'parent-student-relation';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    canPickup: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    canViewAcademics: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<true>;
    canViewFinance: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    family: Schema.Attribute.Relation<'manyToOne', 'api::family.family'>;
    isPrimary: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::parent-student-relation.parent-student-relation'
    > &
      Schema.Attribute.Private;
    notes: Schema.Attribute.Text;
    parent: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    publishedAt: Schema.Attribute.DateTime;
    relationship: Schema.Attribute.Enumeration<
      ['FATHER', 'MOTHER', 'GUARDIAN', 'UNCLE', 'AUNT', 'GRANDPARENT', 'OTHER']
    > &
      Schema.Attribute.Required;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiPaymentCategoryPaymentCategory
  extends Struct.CollectionTypeSchema {
  collectionName: 'payment_categories';
  info: {
    displayName: 'PaymentCategory';
    pluralName: 'payment-categories';
    singularName: 'payment-category';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.String;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::payment-category.payment-category'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiPaymentSettingPaymentSetting
  extends Struct.SingleTypeSchema {
  collectionName: 'payment_settings';
  info: {
    displayName: 'Payment Settings & Methods';
    pluralName: 'payment-settings';
    singularName: 'payment-setting';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    accountHolder: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'2CS COMPLEXE SCOLAIRE'>;
    additionalNotes: Schema.Attribute.Text;
    bankInstructions: Schema.Attribute.Text;
    bankName: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Banque Centrale / Vista Bank Guin\u00E9e'>;
    branchCode: Schema.Attribute.String & Schema.Attribute.DefaultTo<'01001'>;
    cashierHours: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Lundi au Vendredi: 08h00 \u2014 16h00'>;
    cashierLocation: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'B\u00E2timent Administratif, RDC'>;
    contactEmail: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'accounts@2cscomplexes.com'>;
    contactPhone: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'+224 620 00 00 00'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    isBankTransferActive: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<true>;
    isCashierActive: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<true>;
    isMtnMoMoActive: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<true>;
    isOrangeMoneyActive: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::payment-setting.payment-setting'
    > &
      Schema.Attribute.Private;
    mtnMoMoCode: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'*440*XXXXXX#'>;
    mtnMoMoInstructions: Schema.Attribute.String;
    orangeMoneyInstructions: Schema.Attribute.String;
    orangeMoneyMerchant: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'#144*2*1*XXXXX#'>;
    publishedAt: Schema.Attribute.DateTime;
    rib: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'GN04 0001 2345 6789 0123 45'>;
    swift: Schema.Attribute.String & Schema.Attribute.DefaultTo<'VISTGNCON'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiReceiptReceipt extends Struct.CollectionTypeSchema {
  collectionName: 'receipts';
  info: {
    displayName: 'Receipt';
    pluralName: 'receipts';
    singularName: 'receipt';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    generatedDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::receipt.receipt'
    > &
      Schema.Attribute.Private;
    paymentType: Schema.Attribute.Enumeration<
      ['STUDENT_PAYMENT', 'SALARY_PAYMENT']
    > &
      Schema.Attribute.Required;
    pdfUrl: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    qrCode: Schema.Attribute.Text;
    receiptNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    salaryPayment: Schema.Attribute.Relation<
      'manyToOne',
      'api::salary-payment.salary-payment'
    >;
    studentPayment: Schema.Attribute.Relation<
      'manyToOne',
      'api::student-payment.student-payment'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSalaryPaymentSalaryPayment
  extends Struct.CollectionTypeSchema {
  collectionName: 'salary_payments';
  info: {
    displayName: 'SalaryPayment';
    pluralName: 'salary-payments';
    singularName: 'salary-payment';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    amount: Schema.Attribute.Decimal & Schema.Attribute.Required;
    approvedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    currency: Schema.Attribute.String & Schema.Attribute.DefaultTo<'GNF'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::salary-payment.salary-payment'
    > &
      Schema.Attribute.Private;
    notes: Schema.Attribute.Text;
    paidBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    paymentDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    paymentMethod: Schema.Attribute.Enumeration<
      ['CASH', 'BANK', 'MOBILE_MONEY', 'CARD']
    > &
      Schema.Attribute.Required;
    paymentNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    rejectionReason: Schema.Attribute.Text;
    salaryRecord: Schema.Attribute.Relation<
      'manyToOne',
      'api::salary-record.salary-record'
    >;
    staff: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    status: Schema.Attribute.Enumeration<
      ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED']
    > &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSalaryRecordSalaryRecord
  extends Struct.CollectionTypeSchema {
  collectionName: 'salary_records';
  info: {
    displayName: 'SalaryRecord';
    pluralName: 'salary-records';
    singularName: 'salary-record';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    allowances: Schema.Attribute.Decimal & Schema.Attribute.DefaultTo<0>;
    approvedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    baseSalary: Schema.Attribute.Decimal & Schema.Attribute.Required;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    currency: Schema.Attribute.String & Schema.Attribute.DefaultTo<'GNF'>;
    deductions: Schema.Attribute.Decimal & Schema.Attribute.DefaultTo<0>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::salary-record.salary-record'
    > &
      Schema.Attribute.Private;
    month: Schema.Attribute.String & Schema.Attribute.Required;
    netSalary: Schema.Attribute.Decimal & Schema.Attribute.Required;
    notes: Schema.Attribute.Text;
    publishedAt: Schema.Attribute.DateTime;
    recordNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    rejectionReason: Schema.Attribute.Text;
    staff: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    status: Schema.Attribute.Enumeration<
      ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PAID', 'PARTIALLY_PAID']
    > &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    submittedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    year: Schema.Attribute.Integer & Schema.Attribute.Required;
  };
}

export interface ApiSchoolCalendarSchoolCalendar
  extends Struct.CollectionTypeSchema {
  collectionName: 'school_calendars';
  info: {
    displayName: 'School Calendar';
    pluralName: 'school-calendars';
    singularName: 'school-calendar';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    file: Schema.Attribute.Media<'files' | 'images'>;
    label: Schema.Attribute.String;
    level: Schema.Attribute.Enumeration<
      ['ALL_LEVELS', 'PRESCHOOL', 'ELEMENTARY', 'MIDDLE_SCHOOL', 'HIGH_SCHOOL']
    > &
      Schema.Attribute.DefaultTo<'ALL_LEVELS'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-calendar.school-calendar'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    year: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ApiSchoolClassSchoolClass extends Struct.CollectionTypeSchema {
  collectionName: 'school_classes';
  info: {
    displayName: 'School Class';
    pluralName: 'school-classes';
    singularName: 'school-class';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    grade: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-class.school-class'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    students: Schema.Attribute.Relation<
      'manyToMany',
      'plugin::users-permissions.user'
    >;
    teachers: Schema.Attribute.Relation<
      'manyToMany',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSchoolEventSchoolEvent extends Struct.CollectionTypeSchema {
  collectionName: 'school_events';
  info: {
    displayName: 'SchoolEvent';
    pluralName: 'school-events';
    singularName: 'school-event';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    endDate: Schema.Attribute.DateTime;
    isPublished: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-event.school-event'
    > &
      Schema.Attribute.Private;
    location: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    requiresConfirmation: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    startDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    targetAudience: Schema.Attribute.Enumeration<
      ['ALL', 'STUDENTS', 'PARENTS', 'STAFF', 'CLASS']
    > &
      Schema.Attribute.DefaultTo<'ALL'>;
    targetClass: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    type: Schema.Attribute.Enumeration<
      [
        'ACADEMIC',
        'EXAM',
        'HOLIDAY',
        'MEETING',
        'SPORTS',
        'CULTURAL',
        'TRIP',
        'OTHER',
      ]
    > &
      Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSchoolExamSchoolExam extends Struct.CollectionTypeSchema {
  collectionName: 'school_exams';
  info: {
    displayName: 'School Exam';
    pluralName: 'school-exams';
    singularName: 'school-exam';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    assessmentCategory: Schema.Attribute.Relation<
      'manyToOne',
      'api::assessment-category.assessment-category'
    >;
    blueprint: Schema.Attribute.Relation<
      'manyToOne',
      'api::assessment-blueprint.assessment-blueprint'
    >;
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    closed: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    date: Schema.Attribute.Date & Schema.Attribute.Required;
    dueDate: Schema.Attribute.Date;
    endTime: Schema.Attribute.Time & Schema.Attribute.Required;
    examStatus: Schema.Attribute.Enumeration<
      [
        'DRAFT',
        'PUBLISHED',
        'OPEN',
        'CLOSED',
        'GRADING',
        'COMPLETED',
        'ARCHIVED',
      ]
    > &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-exam.school-exam'
    > &
      Schema.Attribute.Private;
    locked: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    maxScore: Schema.Attribute.Decimal & Schema.Attribute.DefaultTo<100>;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'Exam'>;
    publishedAt: Schema.Attribute.DateTime;
    semester: Schema.Attribute.String & Schema.Attribute.Required;
    semesterRel: Schema.Attribute.Relation<
      'manyToOne',
      'api::semester.semester'
    >;
    startTime: Schema.Attribute.Time & Schema.Attribute.Required;
    subject: Schema.Attribute.Relation<'manyToOne', 'api::subject.subject'>;
    teacher: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    term: Schema.Attribute.String;
    termRel: Schema.Attribute.Relation<'manyToOne', 'api::term.term'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    weight: Schema.Attribute.Integer;
  };
}

export interface ApiSchoolMessageSchoolMessage
  extends Struct.CollectionTypeSchema {
  collectionName: 'school_messages';
  info: {
    displayName: 'SchoolMessage';
    pluralName: 'school-messages';
    singularName: 'school-message';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    attachmentUrl: Schema.Attribute.String;
    body: Schema.Attribute.Text & Schema.Attribute.Required;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    isDeletedByRecipient: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    isDeletedBySender: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    isReadByRecipient: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
    isReadBySender: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-message.school-message'
    > &
      Schema.Attribute.Private;
    parentMessage: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-message.school-message'
    >;
    publishedAt: Schema.Attribute.DateTime;
    readAt: Schema.Attribute.DateTime;
    recipient: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    recipientRole: Schema.Attribute.String;
    sender: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    senderRole: Schema.Attribute.String;
    subject: Schema.Attribute.String & Schema.Attribute.Required;
    threadId: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSchoolNotificationSchoolNotification
  extends Struct.CollectionTypeSchema {
  collectionName: 'school_notifications';
  info: {
    displayName: 'SchoolNotification';
    pluralName: 'school-notifications';
    singularName: 'school-notification';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    actionUrl: Schema.Attribute.String;
    body: Schema.Attribute.Text & Schema.Attribute.Required;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    isRead: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-notification.school-notification'
    > &
      Schema.Attribute.Private;
    metadata: Schema.Attribute.JSON;
    priority: Schema.Attribute.Enumeration<
      ['LOW', 'NORMAL', 'HIGH', 'URGENT']
    > &
      Schema.Attribute.DefaultTo<'NORMAL'>;
    publishedAt: Schema.Attribute.DateTime;
    readAt: Schema.Attribute.DateTime;
    recipient: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    sender: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    type: Schema.Attribute.Enumeration<
      [
        'ATTENDANCE',
        'FEE_REMINDER',
        'PAYMENT',
        'EXAM_RESULT',
        'HOMEWORK',
        'ANNOUNCEMENT',
        'EVENT',
        'BEHAVIOR',
        'SALARY',
        'GENERAL',
      ]
    > &
      Schema.Attribute.DefaultTo<'GENERAL'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSchoolRoomSchoolRoom extends Struct.CollectionTypeSchema {
  collectionName: 'school_rooms';
  info: {
    displayName: 'School Room';
    pluralName: 'school-rooms';
    singularName: 'school-room';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    building: Schema.Attribute.String;
    capacity: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<40>;
    code: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    facilities: Schema.Attribute.JSON;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-room.school-room'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    roomType: Schema.Attribute.Enumeration<
      [
        'CLASSROOM',
        'LABORATORY',
        'COMPUTER_LAB',
        'LIBRARY',
        'SPORTS_HALL',
        'AUDITORIUM',
        'WORKSHOP',
        'OTHER',
      ]
    > &
      Schema.Attribute.DefaultTo<'CLASSROOM'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSemesterSemester extends Struct.CollectionTypeSchema {
  collectionName: 'semesters';
  info: {
    displayName: 'Semester';
    pluralName: 'semesters';
    singularName: 'semester';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    endDate: Schema.Attribute.Date;
    exams: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-exam.school-exam'
    >;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::semester.semester'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    order: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<1>;
    periodType: Schema.Attribute.Enumeration<
      ['SEMESTER', 'TERM', 'QUARTER', 'MODULE']
    > &
      Schema.Attribute.DefaultTo<'SEMESTER'>;
    publishedAt: Schema.Attribute.DateTime;
    startDate: Schema.Attribute.Date;
    terms: Schema.Attribute.Relation<'oneToMany', 'api::term.term'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiStaffMemberStaffMember extends Struct.CollectionTypeSchema {
  collectionName: 'staff_members';
  info: {
    displayName: 'Staff Member';
    pluralName: 'staff-members';
    singularName: 'staff-member';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    bio: Schema.Attribute.Text;
    breadcrumb_item: Schema.Attribute.Component<'shared.readcrumb', true>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    email: Schema.Attribute.Email &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    heading: Schema.Attribute.Text;
    image: Schema.Attribute.Media<'images'>;
    is_featured: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    isLeadership: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    lead_text: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::staff-member.staff-member'
    > &
      Schema.Attribute.Private;
    meet_text: Schema.Attribute.Text;
    name: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    role: Schema.Attribute.String;
    sort_order: Schema.Attribute.Integer;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiStudentInvoiceStudentInvoice
  extends Struct.CollectionTypeSchema {
  collectionName: 'student_invoices';
  info: {
    displayName: 'StudentInvoice';
    pluralName: 'student-invoices';
    singularName: 'student-invoice';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    approvedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    currency: Schema.Attribute.String & Schema.Attribute.DefaultTo<'GNF'>;
    dueDate: Schema.Attribute.Date & Schema.Attribute.Required;
    invoiceNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    items: Schema.Attribute.JSON & Schema.Attribute.Required;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::student-invoice.student-invoice'
    > &
      Schema.Attribute.Private;
    month: Schema.Attribute.String & Schema.Attribute.Required;
    notes: Schema.Attribute.Text;
    publishedAt: Schema.Attribute.DateTime;
    rejectionReason: Schema.Attribute.Text;
    remainingBalance: Schema.Attribute.Decimal & Schema.Attribute.Required;
    status: Schema.Attribute.Enumeration<
      ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PAID', 'PARTIALLY_PAID']
    > &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    submittedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    subtotal: Schema.Attribute.Decimal & Schema.Attribute.Required;
    totalPaid: Schema.Attribute.Decimal & Schema.Attribute.DefaultTo<0>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    year: Schema.Attribute.Integer & Schema.Attribute.Required;
  };
}

export interface ApiStudentLifeSectionStudentLifeSection
  extends Struct.SingleTypeSchema {
  collectionName: 'student_life_sections';
  info: {
    displayName: 'Student Life Section';
    pluralName: 'student-life-sections';
    singularName: 'student-life-section';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    heading: Schema.Attribute.String;
    image_1: Schema.Attribute.Media<'images'>;
    image_2: Schema.Attribute.Media<'images'>;
    image_3: Schema.Attribute.Media<'images'>;
    image_4: Schema.Attribute.Media<'images'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::student-life-section.student-life-section'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    school_name: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiStudentPaymentStudentPayment
  extends Struct.CollectionTypeSchema {
  collectionName: 'student_payments';
  info: {
    displayName: 'StudentPayment';
    pluralName: 'student-payments';
    singularName: 'student-payment';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    amount: Schema.Attribute.Decimal & Schema.Attribute.Required;
    approvedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    currency: Schema.Attribute.String & Schema.Attribute.DefaultTo<'GNF'>;
    exchangeRate: Schema.Attribute.Decimal;
    invoice: Schema.Attribute.Relation<
      'manyToOne',
      'api::student-invoice.student-invoice'
    >;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::student-payment.student-payment'
    > &
      Schema.Attribute.Private;
    notes: Schema.Attribute.Text;
    originalAmount: Schema.Attribute.Decimal;
    paymentCategory: Schema.Attribute.Enumeration<
      ['TUITION', 'TRANSPORT', 'TSHIRT', 'REGISTRATION', 'OTHER']
    > &
      Schema.Attribute.Required;
    paymentDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    paymentMethod: Schema.Attribute.Enumeration<
      ['CASH', 'BANK', 'MOBILE_MONEY', 'CARD']
    > &
      Schema.Attribute.Required;
    paymentNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    receivedBy: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    rejectionReason: Schema.Attribute.Text;
    status: Schema.Attribute.Enumeration<
      ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED']
    > &
      Schema.Attribute.DefaultTo<'DRAFT'>;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiSubjectSubject extends Struct.CollectionTypeSchema {
  collectionName: 'subjects';
  info: {
    displayName: 'Subject';
    pluralName: 'subjects';
    singularName: 'subject';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    code: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::subject.subject'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTeacherAssignmentTeacherAssignment
  extends Struct.CollectionTypeSchema {
  collectionName: 'teacher_assignments';
  info: {
    displayName: 'Teacher Assignment';
    pluralName: 'teacher-assignments';
    singularName: 'teacher-assignment';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::teacher-assignment.teacher-assignment'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    subjects: Schema.Attribute.Relation<'manyToMany', 'api::subject.subject'>;
    teacher: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTermTerm extends Struct.CollectionTypeSchema {
  collectionName: 'terms';
  info: {
    displayName: 'Term';
    pluralName: 'terms';
    singularName: 'term';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    exams: Schema.Attribute.Relation<
      'oneToMany',
      'api::school-exam.school-exam'
    >;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<'oneToMany', 'api::term.term'> &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    semester: Schema.Attribute.Relation<'manyToOne', 'api::semester.semester'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTestimonialTestimonial extends Struct.CollectionTypeSchema {
  collectionName: 'testimonials';
  info: {
    displayName: 'Testimonial';
    pluralName: 'testimonials';
    singularName: 'testimonial';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    image: Schema.Attribute.Media<'images'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::testimonial.testimonial'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    quote: Schema.Attribute.Text;
    role: Schema.Attribute.String;
    type: Schema.Attribute.Enumeration<['PARENT', 'STUDENT', 'ALUMNI']>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTimeSlotTimeSlot extends Struct.CollectionTypeSchema {
  collectionName: 'time_slots';
  info: {
    displayName: 'Time Slot';
    pluralName: 'time-slots';
    singularName: 'time-slot';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    code: Schema.Attribute.String;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    endTime: Schema.Attribute.Time & Schema.Attribute.Required;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::time-slot.time-slot'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    order: Schema.Attribute.Integer & Schema.Attribute.DefaultTo<1>;
    publishedAt: Schema.Attribute.DateTime;
    slotType: Schema.Attribute.Enumeration<
      ['LESSON', 'BREAK', 'LUNCH', 'ASSEMBLY', 'EXAM', 'EXTRACURRICULAR']
    > &
      Schema.Attribute.DefaultTo<'LESSON'>;
    startTime: Schema.Attribute.Time & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTimetableEntryTimetableEntry
  extends Struct.CollectionTypeSchema {
  collectionName: 'timetable_entries';
  info: {
    displayName: 'Timetable Entry';
    pluralName: 'timetable-entries';
    singularName: 'timetable-entry';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    classe: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    dayOfWeek: Schema.Attribute.Enumeration<
      [
        'MONDAY',
        'TUESDAY',
        'WEDNESDAY',
        'THURSDAY',
        'FRIDAY',
        'SATURDAY',
        'SUNDAY',
      ]
    > &
      Schema.Attribute.Required;
    endTime: Schema.Attribute.Time & Schema.Attribute.Required;
    lessonType: Schema.Attribute.Enumeration<
      [
        'REGULAR',
        'PRACTICAL',
        'LAB',
        'TUTORIAL',
        'BREAK',
        'LUNCH',
        'ASSEMBLY',
        'EXAM',
        'STUDY',
        'SPORTS',
        'OTHER',
      ]
    > &
      Schema.Attribute.DefaultTo<'REGULAR'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::timetable-entry.timetable-entry'
    > &
      Schema.Attribute.Private;
    notes: Schema.Attribute.Text;
    periodName: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    room: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-room.school-room'
    >;
    roomName: Schema.Attribute.String;
    semester: Schema.Attribute.Relation<'manyToOne', 'api::semester.semester'>;
    startTime: Schema.Attribute.Time & Schema.Attribute.Required;
    status: Schema.Attribute.Enumeration<['DRAFT', 'PUBLISHED', 'ARCHIVED']> &
      Schema.Attribute.DefaultTo<'PUBLISHED'>;
    subject: Schema.Attribute.Relation<'manyToOne', 'api::subject.subject'>;
    teacher: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTranscriptTranscript extends Struct.CollectionTypeSchema {
  collectionName: 'transcripts';
  info: {
    displayName: 'Transcript';
    pluralName: 'transcripts';
    singularName: 'transcript';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    averageScore: Schema.Attribute.Decimal;
    class: Schema.Attribute.Relation<
      'manyToOne',
      'api::school-class.school-class'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    generationDate: Schema.Attribute.DateTime & Schema.Attribute.Required;
    gpa: Schema.Attribute.Decimal;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::transcript.transcript'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    referenceNumber: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    semesters: Schema.Attribute.Relation<
      'manyToMany',
      'api::semester.semester'
    >;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    terms: Schema.Attribute.Relation<'manyToMany', 'api::term.term'>;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface ApiTransportAssignmentTransportAssignment
  extends Struct.CollectionTypeSchema {
  collectionName: 'transport_assignments';
  info: {
    displayName: 'TransportAssignment';
    pluralName: 'transport-assignments';
    singularName: 'transport-assignment';
  };
  options: {
    draftAndPublish: false;
  };
  attributes: {
    academicYear: Schema.Attribute.Relation<
      'manyToOne',
      'api::academic-year.academic-year'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    driver: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    dropoffPoint: Schema.Attribute.String & Schema.Attribute.Required;
    dropoffTime: Schema.Attribute.Time;
    isActive: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::transport-assignment.transport-assignment'
    > &
      Schema.Attribute.Private;
    notes: Schema.Attribute.Text;
    pickupPoint: Schema.Attribute.String & Schema.Attribute.Required;
    pickupTime: Schema.Attribute.Time;
    publishedAt: Schema.Attribute.DateTime;
    routeName: Schema.Attribute.String & Schema.Attribute.Required;
    student: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.user'
    >;
    transportFee: Schema.Attribute.Decimal;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    vehicleInfo: Schema.Attribute.String;
  };
}

export interface ApiVideoSectionVideoSection extends Struct.SingleTypeSchema {
  collectionName: 'video_sections';
  info: {
    displayName: 'Video Section';
    pluralName: 'video-sections';
    singularName: 'video-section';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::video-section.video-section'
    > &
      Schema.Attribute.Private;
    overlay_author: Schema.Attribute.String;
    overlay_quote: Schema.Attribute.Text;
    overlay_subtitle: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    video: Schema.Attribute.Media<'videos'>;
  };
}

export interface ApiWhyChooseUsSectionWhyChooseUsSection
  extends Struct.SingleTypeSchema {
  collectionName: 'why_choose_us_sections';
  info: {
    displayName: 'Why Choose Us Section';
    pluralName: 'why-choose-us-sections';
    singularName: 'why-choose-us-section';
  };
  options: {
    draftAndPublish: true;
  };
  attributes: {
    cards: Schema.Attribute.Component<'shared.feature-card', true>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.Text;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'api::why-choose-us-section.why-choose-us-section'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginContentReleasesRelease
  extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_releases';
  info: {
    displayName: 'Release';
    pluralName: 'releases';
    singularName: 'release';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    actions: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::content-releases.release-action'
    >;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::content-releases.release'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    publishedAt: Schema.Attribute.DateTime;
    releasedAt: Schema.Attribute.DateTime;
    scheduledAt: Schema.Attribute.DateTime;
    status: Schema.Attribute.Enumeration<
      ['ready', 'blocked', 'failed', 'done', 'empty']
    > &
      Schema.Attribute.Required;
    timezone: Schema.Attribute.String;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginContentReleasesReleaseAction
  extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_release_actions';
  info: {
    displayName: 'Release Action';
    pluralName: 'release-actions';
    singularName: 'release-action';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    contentType: Schema.Attribute.String & Schema.Attribute.Required;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    entryDocumentId: Schema.Attribute.String;
    isEntryValid: Schema.Attribute.Boolean;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::content-releases.release-action'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    release: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::content-releases.release'
    >;
    type: Schema.Attribute.Enumeration<['publish', 'unpublish']> &
      Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginI18NLocale extends Struct.CollectionTypeSchema {
  collectionName: 'i18n_locale';
  info: {
    collectionName: 'locales';
    description: '';
    displayName: 'Locale';
    pluralName: 'locales';
    singularName: 'locale';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    code: Schema.Attribute.String & Schema.Attribute.Unique;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::i18n.locale'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMax<
        {
          max: 50;
          min: 1;
        },
        number
      >;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginReviewWorkflowsWorkflow
  extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_workflows';
  info: {
    description: '';
    displayName: 'Workflow';
    name: 'Workflow';
    pluralName: 'workflows';
    singularName: 'workflow';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    contentTypes: Schema.Attribute.JSON &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'[]'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::review-workflows.workflow'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    stageRequiredToPublish: Schema.Attribute.Relation<
      'oneToOne',
      'plugin::review-workflows.workflow-stage'
    >;
    stages: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::review-workflows.workflow-stage'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginReviewWorkflowsWorkflowStage
  extends Struct.CollectionTypeSchema {
  collectionName: 'strapi_workflows_stages';
  info: {
    description: '';
    displayName: 'Stages';
    name: 'Workflow Stage';
    pluralName: 'workflow-stages';
    singularName: 'workflow-stage';
  };
  options: {
    draftAndPublish: false;
    version: '1.1.0';
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    color: Schema.Attribute.String & Schema.Attribute.DefaultTo<'#4945FF'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::review-workflows.workflow-stage'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String;
    permissions: Schema.Attribute.Relation<'manyToMany', 'admin::permission'>;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    workflow: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::review-workflows.workflow'
    >;
  };
}

export interface PluginUploadFile extends Struct.CollectionTypeSchema {
  collectionName: 'files';
  info: {
    description: '';
    displayName: 'File';
    pluralName: 'files';
    singularName: 'file';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    alternativeText: Schema.Attribute.Text;
    caption: Schema.Attribute.Text;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    ext: Schema.Attribute.String;
    focalPoint: Schema.Attribute.JSON;
    folder: Schema.Attribute.Relation<'manyToOne', 'plugin::upload.folder'> &
      Schema.Attribute.Private;
    folderPath: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.Private &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    formats: Schema.Attribute.JSON;
    hash: Schema.Attribute.String & Schema.Attribute.Required;
    height: Schema.Attribute.Integer;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::upload.file'
    > &
      Schema.Attribute.Private;
    mime: Schema.Attribute.String & Schema.Attribute.Required;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    previewUrl: Schema.Attribute.Text;
    provider: Schema.Attribute.String & Schema.Attribute.Required;
    provider_metadata: Schema.Attribute.JSON;
    publishedAt: Schema.Attribute.DateTime;
    related: Schema.Attribute.Relation<'morphToMany'>;
    size: Schema.Attribute.Decimal & Schema.Attribute.Required;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    url: Schema.Attribute.Text & Schema.Attribute.Required;
    width: Schema.Attribute.Integer;
  };
}

export interface PluginUploadFolder extends Struct.CollectionTypeSchema {
  collectionName: 'upload_folders';
  info: {
    displayName: 'Folder';
    pluralName: 'folders';
    singularName: 'folder';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    children: Schema.Attribute.Relation<'oneToMany', 'plugin::upload.folder'>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    files: Schema.Attribute.Relation<'oneToMany', 'plugin::upload.file'>;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::upload.folder'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    parent: Schema.Attribute.Relation<'manyToOne', 'plugin::upload.folder'>;
    path: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 1;
      }>;
    pathId: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.Unique;
    publishedAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginUsersPermissionsPermission
  extends Struct.CollectionTypeSchema {
  collectionName: 'up_permissions';
  info: {
    description: '';
    displayName: 'Permission';
    name: 'permission';
    pluralName: 'permissions';
    singularName: 'permission';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    action: Schema.Attribute.String & Schema.Attribute.Required;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::users-permissions.permission'
    > &
      Schema.Attribute.Private;
    publishedAt: Schema.Attribute.DateTime;
    role: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.role'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
  };
}

export interface PluginUsersPermissionsRole
  extends Struct.CollectionTypeSchema {
  collectionName: 'up_roles';
  info: {
    description: '';
    displayName: 'Role';
    name: 'role';
    pluralName: 'roles';
    singularName: 'role';
  };
  options: {
    draftAndPublish: false;
  };
  pluginOptions: {
    'content-manager': {
      visible: false;
    };
    'content-type-builder': {
      visible: false;
    };
  };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    description: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::users-permissions.role'
    > &
      Schema.Attribute.Private;
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 3;
      }>;
    permissions: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::users-permissions.permission'
    >;
    publishedAt: Schema.Attribute.DateTime;
    type: Schema.Attribute.String & Schema.Attribute.Unique;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    users: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::users-permissions.user'
    >;
  };
}

export interface PluginUsersPermissionsUser
  extends Struct.CollectionTypeSchema {
  collectionName: 'up_users';
  info: {
    description: '';
    displayName: 'User';
    name: 'user';
    pluralName: 'users';
    singularName: 'user';
  };
  options: {
    draftAndPublish: false;
    timestamps: true;
  };
  attributes: {
    address: Schema.Attribute.Text;
    birthCity: Schema.Attribute.String;
    birthCountry: Schema.Attribute.String;
    birthDate: Schema.Attribute.Date;
    blocked: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    confirmationToken: Schema.Attribute.String & Schema.Attribute.Private;
    confirmed: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    createdAt: Schema.Attribute.DateTime;
    createdBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    email: Schema.Attribute.Email &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    enrolledClasses: Schema.Attribute.Relation<
      'manyToMany',
      'api::school-class.school-class'
    >;
    familyMemberships: Schema.Attribute.Relation<
      'manyToMany',
      'api::family.family'
    >;
    firstName: Schema.Attribute.String;
    gender: Schema.Attribute.Enumeration<['Male', 'Female', 'Other']>;
    lastName: Schema.Attribute.String;
    locale: Schema.Attribute.String & Schema.Attribute.Private;
    localizations: Schema.Attribute.Relation<
      'oneToMany',
      'plugin::users-permissions.user'
    > &
      Schema.Attribute.Private;
    password: Schema.Attribute.Password &
      Schema.Attribute.Private &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 6;
      }>;
    phoneNumber: Schema.Attribute.String;
    provider: Schema.Attribute.String;
    publishedAt: Schema.Attribute.DateTime;
    resetPasswordToken: Schema.Attribute.String & Schema.Attribute.Private;
    role: Schema.Attribute.Relation<
      'manyToOne',
      'plugin::users-permissions.role'
    >;
    schoolRole: Schema.Attribute.Enumeration<
      [
        'ADMIN',
        'TEACHER',
        'STUDENT',
        'ACCOUNTANT',
        'ACCOUNTLEAD',
        'DRIVER',
        'WORKER',
        'PARENT',
      ]
    >;
    teachingClasses: Schema.Attribute.Relation<
      'manyToMany',
      'api::school-class.school-class'
    >;
    updatedAt: Schema.Attribute.DateTime;
    updatedBy: Schema.Attribute.Relation<'oneToOne', 'admin::user'> &
      Schema.Attribute.Private;
    userId: Schema.Attribute.UID & Schema.Attribute.Unique;
    username: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        minLength: 3;
      }>;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ContentTypeSchemas {
      'admin::api-token': AdminApiToken;
      'admin::api-token-permission': AdminApiTokenPermission;
      'admin::permission': AdminPermission;
      'admin::role': AdminRole;
      'admin::session': AdminSession;
      'admin::transfer-token': AdminTransferToken;
      'admin::transfer-token-permission': AdminTransferTokenPermission;
      'admin::user': AdminUser;
      'api::about-page.about-page': ApiAboutPageAboutPage;
      'api::academic-program.academic-program': ApiAcademicProgramAcademicProgram;
      'api::academic-resource.academic-resource': ApiAcademicResourceAcademicResource;
      'api::academic-result.academic-result': ApiAcademicResultAcademicResult;
      'api::academic-section.academic-section': ApiAcademicSectionAcademicSection;
      'api::academic-year.academic-year': ApiAcademicYearAcademicYear;
      'api::accounting-log.accounting-log': ApiAccountingLogAccountingLog;
      'api::admin-private-document.admin-private-document': ApiAdminPrivateDocumentAdminPrivateDocument;
      'api::assessment-blueprint.assessment-blueprint': ApiAssessmentBlueprintAssessmentBlueprint;
      'api::assessment-category.assessment-category': ApiAssessmentCategoryAssessmentCategory;
      'api::attendance-record.attendance-record': ApiAttendanceRecordAttendanceRecord;
      'api::attendance-session.attendance-session': ApiAttendanceSessionAttendanceSession;
      'api::behavior-record.behavior-record': ApiBehaviorRecordBehaviorRecord;
      'api::blog-post.blog-post': ApiBlogPostBlogPost;
      'api::certificate-mention.certificate-mention': ApiCertificateMentionCertificateMention;
      'api::certificate-type.certificate-type': ApiCertificateTypeCertificateType;
      'api::certificate.certificate': ApiCertificateCertificate;
      'api::contact-info.contact-info': ApiContactInfoContactInfo;
      'api::contact-message.contact-message': ApiContactMessageContactMessage;
      'api::donation.donation': ApiDonationDonation;
      'api::exam-result.exam-result': ApiExamResultExamResult;
      'api::family.family': ApiFamilyFamily;
      'api::financial-report.financial-report': ApiFinancialReportFinancialReport;
      'api::financial-statement.financial-statement': ApiFinancialStatementFinancialStatement;
      'api::footer.footer': ApiFooterFooter;
      'api::gallery-item.gallery-item': ApiGalleryItemGalleryItem;
      'api::grading-scheme.grading-scheme': ApiGradingSchemeGradingScheme;
      'api::hero-slide.hero-slide': ApiHeroSlideHeroSlide;
      'api::learning-material.learning-material': ApiLearningMaterialLearningMaterial;
      'api::login-page.login-page': ApiLoginPageLoginPage;
      'api::map-setting.map-setting': ApiMapSettingMapSetting;
      'api::navbar.navbar': ApiNavbarNavbar;
      'api::news-post.news-post': ApiNewsPostNewsPost;
      'api::newsletter-subscription.newsletter-subscription': ApiNewsletterSubscriptionNewsletterSubscription;
      'api::opportunity.opportunity': ApiOpportunityOpportunity;
      'api::parent-student-relation.parent-student-relation': ApiParentStudentRelationParentStudentRelation;
      'api::payment-category.payment-category': ApiPaymentCategoryPaymentCategory;
      'api::payment-setting.payment-setting': ApiPaymentSettingPaymentSetting;
      'api::receipt.receipt': ApiReceiptReceipt;
      'api::salary-payment.salary-payment': ApiSalaryPaymentSalaryPayment;
      'api::salary-record.salary-record': ApiSalaryRecordSalaryRecord;
      'api::school-calendar.school-calendar': ApiSchoolCalendarSchoolCalendar;
      'api::school-class.school-class': ApiSchoolClassSchoolClass;
      'api::school-event.school-event': ApiSchoolEventSchoolEvent;
      'api::school-exam.school-exam': ApiSchoolExamSchoolExam;
      'api::school-message.school-message': ApiSchoolMessageSchoolMessage;
      'api::school-notification.school-notification': ApiSchoolNotificationSchoolNotification;
      'api::school-room.school-room': ApiSchoolRoomSchoolRoom;
      'api::semester.semester': ApiSemesterSemester;
      'api::staff-member.staff-member': ApiStaffMemberStaffMember;
      'api::student-invoice.student-invoice': ApiStudentInvoiceStudentInvoice;
      'api::student-life-section.student-life-section': ApiStudentLifeSectionStudentLifeSection;
      'api::student-payment.student-payment': ApiStudentPaymentStudentPayment;
      'api::subject.subject': ApiSubjectSubject;
      'api::teacher-assignment.teacher-assignment': ApiTeacherAssignmentTeacherAssignment;
      'api::term.term': ApiTermTerm;
      'api::testimonial.testimonial': ApiTestimonialTestimonial;
      'api::time-slot.time-slot': ApiTimeSlotTimeSlot;
      'api::timetable-entry.timetable-entry': ApiTimetableEntryTimetableEntry;
      'api::transcript.transcript': ApiTranscriptTranscript;
      'api::transport-assignment.transport-assignment': ApiTransportAssignmentTransportAssignment;
      'api::video-section.video-section': ApiVideoSectionVideoSection;
      'api::why-choose-us-section.why-choose-us-section': ApiWhyChooseUsSectionWhyChooseUsSection;
      'plugin::content-releases.release': PluginContentReleasesRelease;
      'plugin::content-releases.release-action': PluginContentReleasesReleaseAction;
      'plugin::i18n.locale': PluginI18NLocale;
      'plugin::review-workflows.workflow': PluginReviewWorkflowsWorkflow;
      'plugin::review-workflows.workflow-stage': PluginReviewWorkflowsWorkflowStage;
      'plugin::upload.file': PluginUploadFile;
      'plugin::upload.folder': PluginUploadFolder;
      'plugin::users-permissions.permission': PluginUsersPermissionsPermission;
      'plugin::users-permissions.role': PluginUsersPermissionsRole;
      'plugin::users-permissions.user': PluginUsersPermissionsUser;
    }
  }
}
