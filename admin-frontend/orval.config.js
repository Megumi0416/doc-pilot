module.exports = {
  adminApi: {
    input: {
      target: 'http://localhost:8080/api-docs/admin',
    },
    output: {
      mode: 'tags-split',
      target: './src/api/generated/endpoints.ts',
      schemas: './src/api/generated/model',
      client: 'axios',
      clean: true,
      prettier: true,
      baseUrl: '',
      override: {
        header: false,
        mutator: {
          path: './src/api/custom-instance.ts',
          name: 'customInstance',
        },
      },
    },
  },
};
