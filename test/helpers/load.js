// Lets node:test require the app's own source (ESM, TS, JSX, CSS modules) with the TypeScript already installed.
// Next compiles these files itself, so nothing here ships. Not named *.test.js: the test glob skips it.
const fs = require('fs');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const root = path.join(__dirname, '../..');
const isAppSource = (file) => ['pages', 'src'].some((dir) => file.startsWith(path.join(root, dir) + path.sep));

const compile = (module, file) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
      allowJs: true,
    },
  });
  module._compile(outputText, file);
};

const plainJs = Module._extensions['.js'];
Module._extensions['.js'] = (module, file) => (isAppSource(file) ? compile : plainJs)(module, file);
for (const ext of ['.ts', '.tsx', '.jsx']) Module._extensions[ext] = compile;
Module._extensions['.css'] = (module) => {
  module.exports = new Proxy({}, { get: (_, name) => (name === '__esModule' ? false : String(name)) });
};

const load = (file) => require(path.join(root, file));

// Server-renders a component the way `next build` does, at a given URL and locale.
function render(Component, { asPath = '/', locale = 'en', props = {} } = {}) {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { ChakraProvider } = require('@chakra-ui/react');
  const { RouterContext } = require('next/dist/shared/lib/router-context');
  const router = {
    asPath, locale, pathname: asPath.split('?')[0], query: {}, locales: ['en', 'zh'], defaultLocale: 'en',
    prefetch: async () => {},
  };
  return renderToStaticMarkup(
    React.createElement(RouterContext.Provider, { value: router },
      React.createElement(ChakraProvider, null, React.createElement(Component, props))),
  );
}

module.exports = { load, render, root };
