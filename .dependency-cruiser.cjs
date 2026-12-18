/** Fronteiras da arquitetura hexagonal (ADR 0001). A CI reprova qualquer import que as quebre. */
module.exports = {
  forbidden: [
    {
      name: 'dominio-puro',
      comment:
        'O domínio só conhece o próprio domínio e src/shared: nada de framework, banco ou outro módulo.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/domain/' },
      to: { pathNot: ['^src/modules/$1/domain/', '^src/shared/'] },
    },
    {
      name: 'aplicacao-sem-adaptadores',
      comment: 'Casos de uso falam com portas, nunca com o adaptador concreto.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/application/' },
      to: { path: '^src/modules/[^/]+/adapters/' },
    },
    {
      name: 'modulo-so-pelo-index',
      comment: 'Um módulo usa outro apenas pelo index.ts público dele.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/[^/]+/', pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/index\\.ts$'] },
    },
    { name: 'sem-ciclos', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.test\\.ts$' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
