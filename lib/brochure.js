const GOOGLE_DRIVE_HOST = "drive.google.com";

export function isValidHttpsUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function getGoogleDriveFileId(value) {
  if (!isValidHttpsUrl(value)) return null;
  const url = new URL(value);
  if (url.hostname !== GOOGLE_DRIVE_HOST) return null;

  const filePath = url.pathname.match(/^\/file\/d\/([^/]+)(?:\/|$)/);
  const path = url.pathname.replace(/\/+$/, "");
  const fileId = filePath?.[1] ||
    (path === "/open" || path === "/uc" ? url.searchParams.get("id") : null);

  return fileId && /^[A-Za-z0-9_-]+$/.test(fileId) ? fileId : null;
}

export function getGoogleDriveLinks(value) {
  const fileId = getGoogleDriveFileId(value);
  if (!fileId) return null;
  const id = encodeURIComponent(fileId);
  return {
    fileId,
    view: `https://${GOOGLE_DRIVE_HOST}/file/d/${id}/view`,
    preview: `https://${GOOGLE_DRIVE_HOST}/file/d/${id}/preview`,
    download: `https://${GOOGLE_DRIVE_HOST}/uc?export=download&id=${id}`,
  };
}

function isLocalPdfPath(value) {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !value.includes("..") &&
    !/[?#]/.test(value) &&
    value.toLowerCase().endsWith(".pdf");
}

export function getBrochureAction(brochure) {
  if (!brochure || brochure.visible === false) return null;

  if (brochure.mode === "link" && isValidHttpsUrl(brochure.url)) {
    const linkType = brochure.linkType ||
      (getGoogleDriveFileId(brochure.url) ? "googleDrive" : "external");

    if (linkType === "googleDrive") {
      const links = getGoogleDriveLinks(brochure.url);
      if (links) {
        return {
          kind: "link",
          href: brochure.clickAction === "download" ? links.download : links.view,
          target: brochure.openInNewTab === false ? undefined : "_blank",
          rel: brochure.openInNewTab === false ? undefined : "noopener noreferrer",
        };
      }
    } else if (linkType === "external") {
      return {
        kind: "link",
        href: brochure.url,
        target: brochure.openInNewTab === false ? undefined : "_blank",
        rel: brochure.openInNewTab === false ? undefined : "noopener noreferrer",
      };
    }
  }

  if (isLocalPdfPath(brochure.file)) {
    return {
      kind: "file",
      href: brochure.file,
      download: brochure.downloadName || true,
    };
  }

  return null;
}
