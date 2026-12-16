export interface ActionMeta {
  title: string;
  subtitle: string;
}

const ACRONYMS: Record<string, string> = {
  ai: "AI",
  api: "API",
  oauth: "OAuth",
  rbac: "RBAC",
};

const ACTION_VERBS: Record<string, { gerund: string; detail: string }> = {
  approve: { gerund: "Approving", detail: "Recording approval for" },
  cancel: { gerund: "Canceling", detail: "Canceling" },
  confirm: { gerund: "Confirming", detail: "Confirming" },
  export: { gerund: "Exporting", detail: "Generating export for" },
  import: { gerund: "Importing", detail: "Importing" },
  publish: { gerund: "Publishing", detail: "Publishing" },
  refresh: { gerund: "Refreshing", detail: "Refreshing" },
  reject: { gerund: "Rejecting", detail: "Recording rejection for" },
  reset: { gerund: "Resetting", detail: "Restoring defaults for" },
  run: { gerund: "Running", detail: "Running" },
  send: { gerund: "Sending", detail: "Sending" },
  submit: { gerund: "Submitting", detail: "Submitting" },
  sync: { gerund: "Syncing", detail: "Synchronizing" },
  upload: { gerund: "Uploading", detail: "Uploading" },
  verify: { gerund: "Verifying", detail: "Verifying" },
};

function isIdSegment(segment: string): boolean {
  if (!segment) return true;
  if (/^\d+$/.test(segment)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(segment)) return true;
  if (/^[0-9a-f]{24}$/i.test(segment)) return true;
  return false;
}

function singularize(word: string): string {
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ses") || word.endsWith("xes") || word.endsWith("ches") || word.endsWith("shes")) {
    return word.slice(0, -2);
  }
  if (word.endsWith("s") && !word.endsWith("ss") && !word.endsWith("us") && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

function humanizeSegment(segment: string, singular = false): string {
  const parts = segment.replace(/[^a-zA-Z0-9_-]+/g, " ").split(/[-_\s]+/).filter(Boolean);
  return parts
    .map((part, idx) => {
      const lower = part.toLowerCase();
      if (ACRONYMS[lower]) return ACRONYMS[lower];
      const word = singular && idx === parts.length - 1 ? singularize(lower) : lower;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function describeEndpointFallback(method: string, endpoint: string): ActionMeta {
  const cleanPath = endpoint.split("?")[0].replace(/^\/(?:api|ai|v\d+)\//i, "/");
  const segments = cleanPath.split("/").filter((s) => s && !isIdSegment(s));
  const last = segments[segments.length - 1]?.toLowerCase() || "";
  const prev = segments[segments.length - 2]?.toLowerCase() || "";
  const actionMatch = ACTION_VERBS[last];
  if (actionMatch && prev) {
    const noun = humanizeSegment(prev, true);
    return { title: `${actionMatch.gerund} ${noun}`, subtitle: `${actionMatch.detail} ${noun.toLowerCase()}...` };
  }
  const noun = humanizeSegment(last || prev || "item", true);
  const nounLower = noun.toLowerCase();
  if (method === "DELETE") return { title: `Deleting ${noun}`, subtitle: `Removing ${nounLower}...` };
  if (method === "PUT" || method === "PATCH") return { title: `Updating ${noun}`, subtitle: `Saving changes to ${nounLower}...` };
  return { title: `Creating ${noun}`, subtitle: `Saving new ${nounLower}...` };
}

export function resolveActionMeta(
  method: string,
  endpoint: string,
  _body?: unknown,
  customLabel?: string,
  customSubtitle?: string
): ActionMeta {
  if (customLabel) {
    return { title: customLabel, subtitle: customSubtitle || "Please wait while your request is being processed..." };
  }

  const m = method.toUpperCase();
  const lower = endpoint.toLowerCase();

  if (lower.includes("/auth/logout") || lower.includes("/logout")) {
    return { title: "Signing Out", subtitle: "Ending your session safely..." };
  }
  if (lower.includes("/auth/login") || lower.includes("/login")) {
    return { title: "Authenticating", subtitle: "Verifying your credentials..." };
  }
  if (lower.includes("/configuration/users") || lower.includes("/users")) {
    if (m === "DELETE") return { title: "Removing User", subtitle: "Updating user access records..." };
    if (m === "POST") return { title: "Creating User", subtitle: "Provisioning account and permissions..." };
    return { title: "Updating User", subtitle: "Saving user details and status..." };
  }
  if (lower.includes("/configuration/roles") || lower.includes("/roles")) {
    if (m === "DELETE") return { title: "Deleting Role", subtitle: "Removing role and attached rules..." };
    if (m === "POST") return { title: "Creating Role", subtitle: "Saving role definitions..." };
    return { title: "Updating Role", subtitle: "Saving role configuration..." };
  }
  if (lower.includes("/permission")) {
    return { title: "Updating Permissions", subtitle: "Synchronizing RBAC access controls..." };
  }
  if (lower.includes("/notifications")) {
    if (lower.includes("/read-all")) return { title: "Marking All as Read", subtitle: "Updating notifications..." };
    return { title: "Updating Notification", subtitle: "Saving notification status..." };
  }
  if (lower.includes("/reports")) {
    return { title: "Generating Report", subtitle: "Compiling report data..." };
  }

  return describeEndpointFallback(m, endpoint);
}
