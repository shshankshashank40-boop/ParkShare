export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'ParkShare REST API',
    version: '1.0.0',
    description:
      'Indian Smart Peer-to-Peer Parking Marketplace API. Production-oriented API documentation with JWT cookie and Bearer auth.',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
      },
    },
  },
  security: [{ bearerAuth: [] }, { cookieAuth: [] }],
  paths: {
    '/api/auth/register': {
      post: {
        summary: 'Register new user',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Aarav Sharma' },
                  email: { type: 'string', example: 'aarav@example.com' },
                  password: { type: 'string', example: 'password123' },
                  phone: { type: 'string', example: '9876543210' },
                  roles: {
                    type: 'array',
                    items: { type: 'string', enum: ['driver', 'owner', 'corporate', 'guard', 'admin'] },
                  },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'User registered' } },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Log in user',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', example: 'aarav@example.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Login successful' } },
      },
    },
    '/api/parking/search': {
      get: {
        summary: 'Search parking spaces with explainable AI ranking',
        tags: ['Parking'],
        parameters: [
          { name: 'area', in: 'query', schema: { type: 'string', example: 'koramangala' } },
          { name: 'vehicleType', in: 'query', schema: { type: 'string', example: 'sedan' } },
          { name: 'startTime', in: 'query', schema: { type: 'string' } },
          { name: 'endTime', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Ranked list of spaces' } },
      },
    },
    '/api/bookings/hold': {
      post: {
        summary: 'Create atomic 15-minute slot reservation hold',
        tags: ['Bookings'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  parkingSpaceId: { type: 'string' },
                  vehicleId: { type: 'string' },
                  startTime: { type: 'string' },
                  endTime: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Hold created' } },
      },
    },
    '/api/guards/verify-pass': {
      post: {
        summary: 'Verify QR pass or booking code at facility gate',
        tags: ['Security Guards'],
        responses: { 200: { description: 'Pass validation result' } },
      },
    },
  },
};
