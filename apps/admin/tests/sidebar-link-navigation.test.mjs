import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const filename = fileURLToPath(
  new URL('../app/components/layout/sidebar-nav-item.tsx', import.meta.url),
);
const localRequire = createRequire(filename);
let pathname;
let links;

function loadSource(file) {
  const loadedModule = { exports: {} };
  const output = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const requireSource = (name) => {
    if (name === 'next/navigation') return { usePathname: () => pathname };
    if (name === 'next/link') {
      return {
        __esModule: true,
        default: (props) => {
          links.push(props);
          return React.createElement('a', { href: props.href }, props.children);
        },
      };
    }
    if (name === '@repo/ui/lib/utils')
      return { cn: (...values) => values.flat().filter(Boolean).join(' ') };
    if (name === './sidebar-navigation') {
      return loadSource(
        fileURLToPath(new URL('../app/components/layout/sidebar-navigation.ts', import.meta.url)),
      );
    }
    if (name === 'radix-ui') {
      // eslint-disable-next-line react/prop-types -- Test double only passes Radix children through.
      const Part = ({ children }) => React.createElement(React.Fragment, null, children);
      return {
        DropdownMenu: Object.fromEntries(
          ['Root', 'Trigger', 'Portal', 'Content', 'Label', 'Item'].map((key) => [key, Part]),
        ),
      };
    }
    return localRequire(name);
  };
  new Function('require', 'module', 'exports', output)(
    requireSource,
    loadedModule,
    loadedModule.exports,
  );
  return loadedModule.exports;
}

const { SidebarNavItem } = loadSource(filename);
const homepage = '/settings/storefront/homepage-sections';
const settings = {
  label: 'Storefront',
  icon: () => null,
  children: [
    { label: 'Homepage sections', href: homepage, icon: () => null },
    { label: 'General settings', href: '/settings/storefront', icon: () => null },
  ],
};

function navigate({ currentPath, href, collapsed, item = settings, activeHref = homepage }) {
  pathname = currentPath;
  links = [];
  let closed = 0;
  renderToStaticMarkup(
    React.createElement(SidebarNavItem, {
      item,
      activeHref,
      collapsed,
      onNavigate: () => {
        closed++;
      },
    }),
  );
  const link = links.find((entry) => entry.href === href);
  assert.ok(link, `navigation link ${href} is rendered`);
  let prevented = false;
  const event = {
    preventDefault: () => {
      prevented = true;
    },
  };
  link.onClick?.(event);
  link.onNavigate?.(event);
  return { prevented, closed };
}

for (const collapsed of [false, true]) {
  test(`reselecting the current page closes navigation without starting a route scroll (collapsed=${collapsed})`, () => {
    assert.deepEqual(navigate({ currentPath: homepage, href: homepage, collapsed }), {
      prevented: true,
      closed: 1,
    });
  });
  test(`a different destination still navigates and closes the menu (collapsed=${collapsed})`, () => {
    assert.deepEqual(navigate({ currentPath: homepage, href: '/settings/storefront', collapsed }), {
      prevented: false,
      closed: 1,
    });
  });
}

test('a highlighted list link still navigates from its detail route', () => {
  assert.deepEqual(
    navigate({
      currentPath: '/products/details/liner',
      href: '/products',
      collapsed: false,
      item: { label: 'Products', href: '/products', icon: () => null },
      activeHref: '/products',
    }),
    { prevented: false, closed: 1 },
  );
});
