function parseSkillsJson(skillsJson) {
  if (!skillsJson) return [];

  if (Array.isArray(skillsJson)) {
    return [...new Map(skillsJson.filter(Boolean).map(item => [item.id, item])).values()];
  }

  const normalized = String(skillsJson).trim();
  if (!normalized) return [];

  try {
    const parsed = JSON.parse(normalized.startsWith('[') ? normalized : `[${normalized}]`);
    return [...new Map(parsed.filter(Boolean).map(item => [item.id, item])).values()];
  } catch {
    const parsed = [];
    for (const chunk of normalized.split('},{')) {
      try {
        const openChunk = chunk.startsWith('{') ? chunk : `{${chunk}`;
        const closeChunk = openChunk.endsWith('}') ? openChunk : `${openChunk}}`;
        parsed.push(JSON.parse(closeChunk));
      } catch {
        // Ignore malformed fragments and continue.
      }
    }

    return [...new Map(parsed.filter(Boolean).map(item => [item.id, item])).values()];
  }
}

module.exports = { parseSkillsJson };
