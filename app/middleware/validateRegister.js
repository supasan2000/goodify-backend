const { body, validationResult } = require("express-validator");

const validateRegister = [
  body("email").isEmail().withMessage("Invalid email format"),

  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long"),

  body("firstName").notEmpty().withMessage("First name is required"),
  body("lastName").notEmpty().withMessage("Last name is required"),

  body("username")
    .isLength({ min: 3, max: 30 })
    .withMessage("Username must be between 3 and 30 characters long")
    .notEmpty()
    .withMessage("Username is required"),

  body("dateOfBirth")
    .isDate({ format: "YYYY-MM-DD" })
    .withMessage("Invalid date format (expected YYYY-MM-DD)")
    .custom((value) => {
      const today = new Date();
      const date = new Date(value);
      if (date >= today) {
        throw new Error("Date of birth cannot be in the future");
      }
      return true;
    }),

  body("gender")
    .isIn(["Male", "Female", "Other"])
    .withMessage("Gender must be either 'Male', 'Female', or 'Other'"),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

module.exports = validateRegister;
