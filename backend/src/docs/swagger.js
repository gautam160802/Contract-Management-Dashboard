const fs = require('fs');
const path = require('path');
const YAML = require('yaml');

function loadOpenApi() {
  const candidates = [
    path.join(__dirname, '../../../docs/openapi.yaml'),
    path.join(__dirname, '../../docs/openapi.yaml'),
  ];
  const specPath = candidates.find((file) => fs.existsSync(file));
  if (!specPath) {
    throw new Error('OpenAPI spec not found');
  }
  return YAML.parse(fs.readFileSync(specPath, 'utf8'));
}

module.exports = { loadOpenApi };
