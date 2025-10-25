function addEmojisAndFormat(text) {
  if (!text) return '';
  let out = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  out = out.replace(/(^|\n)\s*#{1,3}\s*(Overview)/gi, '\n🧠 **$2**\n');
  out = out.replace(/(^|\n)\s*#{1,3}\s*(Steps|Plan|Action)/gi, '\n⚙️ **$2**\n');
  out = out.replace(/(^|\n)\s*#{1,3}\s*(Insight|Quick Insight)/gi, '\n💡 **$2**\n');
  out = out.replace(/^\s*-\s+/gm, '• ');
  return out;
}
function formatResponse(text) {
  const formatted = addEmojisAndFormat(text);
  return formatted;
}
module.exports = { formatResponse };
