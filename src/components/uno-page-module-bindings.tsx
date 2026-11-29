import type { UnoLayoutStackPropsShape } from "../core/modules/builtin/layout-stack";
import type { RegisteredPageId } from "../core/modules/page-capabilities";
import type { UnoModuleRenderer } from "./uno-module-host";

// The host supplies props validated by the descriptor and children rendered by the Page walker.
export const pageModuleBindings = Object.freeze({
  "layout.stack": ({ props, section }) => {
    if (!section) return null;
    const { gap, position, surface } = props as UnoLayoutStackPropsShape;
    return <div className="uno-json-stack" data-uno-gap={gap ?? "normal"} data-uno-position={position}
      data-uno-surface={surface} id={section.id}>{section.children}</div>;
  },
} satisfies Record<RegisteredPageId, UnoModuleRenderer>);