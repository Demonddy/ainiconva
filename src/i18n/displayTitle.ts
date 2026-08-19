const PLACEHOLDER_TITLES = new Set(
  [
    "",
    "untitled",
    "untitled session",
    "new chat",
    "sesión sin título",
    "chat nuevo",
    "未命名会话",
    "新对话",
    "session sans titre",
    "nouveau chat",
    "unbenannte sitzung",
    "neuer chat",
    "無題のセッション",
    "新しいチャット",
    "sessão sem título",
    "novo chat",
    "제목 없는 세션",
    "새 채팅",
    "جلسة بلا عنوان",
    "دردشة جديدة",
    "बिना शीर्षक का सत्र",
    "नई चैट",
    "сессия без названия",
    "новый чат",
  ].map((title) => title.toLowerCase()),
);

export function isPlaceholderSessionTitle(title: string | null | undefined) {
  return PLACEHOLDER_TITLES.has((title?.trim() ?? "").toLowerCase());
}

export function displaySessionTitle(title: string | null | undefined, t: (key: string) => string) {
  if (isPlaceholderSessionTitle(title)) return t("session.untitled");
  return title?.trim() ?? "";
}
