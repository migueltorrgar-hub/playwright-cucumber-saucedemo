
module.exports = {
  default: {
    paths: ['features/**/*.feature'],
    requireModule: ['tsx/cjs'],
    require: [
      'src/support/**/*.ts',
      'src/step-definitions/**/*.ts',
       'src/api/step-definitions/**/*.ts'
    ],
    format: [
      'progress',
      'html:reports/cucumber-report.html'
    ],
    publishQuiet: true
  }
};