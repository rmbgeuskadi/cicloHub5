// Pruebas que necesitan las bases de datos arrancadas: ficheros *.int-spec.ts.
module.exports = { ...require('./jest.config'), testRegex: '.*\\.int-spec\\.ts$' };
