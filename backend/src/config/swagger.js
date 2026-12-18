const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Ndugu Academy API',
      version: '1.0.0',
      description: 'REST API for the Ndugu Academy School Management System (Uganda). Covers student management, academics, finance (UGX/MTN MoMo), LMS, HR, hostel, library, admissions, and more.',
      contact: {
        name: 'Ndugu Academy',
      },
    },
    servers: [
      { url: '/api', description: 'Current server' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT access token. Obtain via POST /api/auth/login',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: { message: { type: 'string' } },
            },
          },
        },
        Student: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            studentId: { type: 'string', example: 'UG-2026-0001' },
            admissionNumber: { type: 'string', example: 'ADM-2026-0001' },
            studentStatus: { type: 'string', enum: ['applicant','admitted','enrolled','active','transferred','graduated','alumni','suspended','withdrawn'] },
            currentClass: { type: 'string', description: 'Class ObjectId' },
            user: { type: 'string', description: 'User account ObjectId' },
          },
        },
        Class: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string', example: 'Senior 1' },
            level: { type: 'string', example: 'S1' },
            academicYear: { type: 'string' },
            streams: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, capacity: { type: 'integer' } } } },
          },
        },
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['super-admin','admin','supervisor','headteacher','hod','director-of-studies','deputy-head','bursar','inventory-manager','registrar','academic-admin','class-teacher','teacher','student','parent'] },
            isActive: { type: 'boolean' },
          },
        },
        PaginatedStudents: {
          type: 'object',
          properties: {
            data: { type: 'array', items: { '$ref': '#/components/schemas/Student' } },
            total: { type: 'integer' },
            page: { type: 'integer' },
            totalPages: { type: 'integer' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [
    './src/routes/*.js',
    './src/modules/*/routes/*.js',
  ],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;
