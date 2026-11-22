const app = require("./app");
require("dotenv").config();

const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`🚀 [NOTIFICATIONS SERVICE] corriendo en http://localhost:${PORT}`);
});
