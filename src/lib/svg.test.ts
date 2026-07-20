import { describe, expect, it } from "vitest";
import { createDocument, createEffect, createLayer } from "./defaults";
import { parseSvgDocument, sanitizeImportedSvg, serializeSvg } from "./svg";

describe("SVG serialization", () => {
  it("round-trips the editable document and emits native filters", () => {
    const document = createDocument();
    document.layers = [createLayer("rect", { filters: [createEffect("blur"), createEffect("displace"), createEffect("specular")] })];
    const markup = serializeSvg(document);
    expect(markup).toContain("<feGaussianBlur");
    expect(markup).toContain("<feDisplacementMap");
    expect(markup).toContain("<feSpecularLighting");
    expect(parseSvgDocument(markup)?.layers[0].type).toBe("rect");
  });

  it("removes active content from imported SVG", () => {
    const imported = sanitizeImportedSvg('<svg width="200" height="100"><script>alert(1)</script><rect onclick="alert(2)" width="20" height="20"/><image href="https://example.com/x.png"/></svg>');
    expect(imported.inner).not.toContain("script");
    expect(imported.inner).not.toContain("onclick");
    expect(imported.inner).not.toContain("https://");
    expect(imported.width).toBe(200);
  });

  it("supports the complete SVG Create filter palette", () => {
    const kinds = ["blur", "shadow", "noise", "displace", "duotone", "posterize", "blend", "composite", "morphology", "offset", "flood", "convolve", "diffuse", "specular", "tile", "image", "merge"] as const;
    const document = createDocument();
    document.layers = [createLayer("ellipse", { filters: kinds.map(createEffect) })];
    const markup = serializeSvg(document);
    ["feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix", "feDiffuseLighting", "feDisplacementMap", "feDropShadow", "feFlood", "feGaussianBlur", "feImage", "feMerge", "feMorphology", "feOffset", "feSpecularLighting", "feTile", "feTurbulence"].forEach((tag) => expect(markup).toContain(`<${tag}`));
  });
});
