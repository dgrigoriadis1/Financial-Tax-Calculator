import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";

// Renders a component into a jsdom page for tests that check what a tap or a change does
// (the state behind a transition: aria attributes, data-state, the label shown). Files that
// use it start with `// @vitest-environment jsdom`.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export interface Rendered {
  container: HTMLElement;
  rerender: <P extends object>(type: ComponentType<P>, props: P) => void;
  unmount: () => void;
}

export function render<P extends object>(type: ComponentType<P>, props: P): Rendered {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root;
  act(() => {
    root = createRoot(container);
    root.render(createElement(type, props));
  });
  return {
    container,
    rerender: (t, p) => act(() => root.render(createElement(t, p))),
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

export const click = (el: Element | null) => act(() => { (el as HTMLElement).click(); });
export { act };
