// Nunca embutir assets como data: URI: a CSP do servidor (default-src 'self') bloqueia.
export default { build: { assetsInlineLimit: 0 } };
