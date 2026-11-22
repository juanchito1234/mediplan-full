const authorize = async (req, res, next) => {
  const apiKey = req.headers["x-api-key"];
  if (apiKey && apiKey === process.env.INTERNAL_API_KEY) {
    return next();
  }
  return res.status(401).json({ message: 'Unauthorized: Invalid API Key' });
};

module.exports = authorize;
