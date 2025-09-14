
// Centralized feature flags for the Scenius application.
// Set flags to `true` to enable features during development. These should be `false` by default in production
// and controlled by a proper feature flagging service.

export const featureFlags = {
  // Enables the new Catalog feature in the project navigation.
  catalog_v1: true,

  // Enables the shared drag-and-drop foundation.
  dnd: true,

  // Enables the highlight-to-tag feature in the Advanced Breakdown Editor.
  SCRIPT_HIGHLIGHT_TAGS: true,

  // Enables the resizable split view in the Advanced Breakdown Editor.
  SCRIPT_SPLIT_RESIZER: true,
};
