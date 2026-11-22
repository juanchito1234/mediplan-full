const app = require("./index");
require("dotenv").config();

const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`🚀 [PATIENT SERVICE] corriendo en http://localhost:${PORT}`);
});
