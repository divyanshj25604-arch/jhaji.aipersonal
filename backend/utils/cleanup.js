const fs = require('fs');
const path = require('path');
function cleanup({ uploadsDir, outputsDir, maxAgeHours = 24 }) {
  const maxAge = maxAgeHours * 3600 * 1000;
  [uploadsDir, outputsDir].forEach(dir => {
    if (!dir) return;
    fs.readdir(dir, (err, files) => {
      if (err) return;
      files.forEach(f => {
        const p = path.join(dir, f);
        fs.stat(p, (e, stat) => {
          if (e) return;
          if (Date.now() - stat.mtimeMs > maxAge) {
            fs.unlink(p, () => {});
          }
        });
      });
    });
  });
}
module.exports = cleanup;
