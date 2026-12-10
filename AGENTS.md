## Cloud schema
- Keep the Cloud schema aligned with the existing social-network queries and regenerate client types through migrations; empty generated types must not be patched with invented declarations.
- Social read policies must share caller-scoped block/privacy checks and inherit parent-content access; verify with signed-in visitor integration tests, then remove fixture data through the Cloud data-change tool because sandbox credentials cannot delete or impersonate visitors.
## Social presentation
- Use the shared PortellaHeader for social navigation and keep the home layout in Dashboard; the same navigation stays consistent across authenticated pages.
- Render an explicitly labeled illustrative preview for signed-out visitors; authenticated feeds and panels must show Cloud data, never example activity.
- Express the social palette through global semantic tokens; preserve existing Cloud permissions and operations during visual redesigns.
