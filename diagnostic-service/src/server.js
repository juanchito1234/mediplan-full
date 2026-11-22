const app = require("./index");
require("dotenv").config();

const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`🚀 [DIAGNOSTIC SERVICE] corriendo en http://localhost:${PORT}`);
});
