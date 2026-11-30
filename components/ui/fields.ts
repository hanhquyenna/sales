/* FIX WAVE F — the ONE field spec, shared by app AND website forms:
   32px height, 6px radius, hairline border, white bg, 13px/500 text,
   focus = .field-focus dashed outline (AUD-044). The class string is
   the .field-app token in app/globals.css; settings' inputCls in
   components/app/settings/controls.tsx is the same spec and re-exports
   this value so there is exactly one definition. */
export const fieldCls = "field-app field-focus";
