const { body, param, query } = require('express-validator');

const employeeValidators = [
    ...['first_name', 'last_name', 'position', 'department'].map(
        (field) =>
            body(field)
                .isString()
                .withMessage(`${field} must be a string`)
                .bail()
                .trim()
                .isLength({ min: 1, max: 100 })
                .withMessage(`${field} must contain 1 to 100 characters`)
    ),

    body('email')
        .isString()
        .withMessage('Email must be a string')
        .bail()
        .trim()
        .isLength({ max: 254 })
        .withMessage('Email must not exceed 254 characters')
        .isEmail()
        .withMessage('A valid email is required')
        .toLowerCase(),

    body('salary')
    .custom((value) => {
        if (typeof value === 'number') {
            return Number.isFinite(value) && value >= 0.01;
        }

        if (typeof value !== 'string') {
            return false;
        }

        const salary = value.trim();

        return (
            /^\d+(\.\d{1,2})?$/.test(salary) &&
            Number.isFinite(Number(salary)) &&
            Number(salary) >= 0.01
        );
    })
    .withMessage(
        'Salary must be a positive number with at most two decimal places'
    )
    .bail()
    .toFloat(),

    body('date_of_joining')
        .isString()
        .withMessage('Date of joining must be a string')
        .bail()
        .matches(/^\d{4}-\d{2}-\d{2}$/)
        .withMessage('Date of joining must use YYYY-MM-DD')
        .bail()
        .isISO8601({ strict: true })
        .withMessage('Date of joining must be a valid date'),

    body('user')
        .not()
        .exists()
        .withMessage('Employee ownership is assigned automatically'),

    body('_id')
        .not()
        .exists()
        .withMessage('Employee ID is generated automatically')
];

const employeeIdValidator = [
    param('eid')
        .isMongoId()
        .withMessage('Employee ID must be a valid MongoDB ObjectId')
];

const deleteEmployeeIdValidator = [
    query('eid')
        .isMongoId()
        .withMessage('Employee ID must be a valid MongoDB ObjectId')
];

const searchEmployeeValidators = [
    query('department')
        .optional()
        .isString()
        .withMessage('Department must be a string')
        .bail()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Department must contain between 1 and 100 characters'),

    query('position')
        .optional()
        .isString()
        .withMessage('Position must be a string')
        .bail()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Position must contain between 1 and 100 characters'),

    query().custom((value) => {
        const allowedFields = ['department', 'position'];

        if (Object.keys(value).some(
            (field) => !allowedFields.includes(field)
        )) {
            throw new Error('Only department and position are allowed');
        }

        if (
            value.department === undefined &&
            value.position === undefined
        ) {
            throw new Error('Provide a department or position to search');
        }

        return true;
    }),

        body('profile_picture_public_id')
        .not()
        .exists()
        .withMessage('Picture identifier is assigned automatically'),
];

module.exports = {
    employeeValidators,
    employeeIdValidator,
    deleteEmployeeIdValidator,
    searchEmployeeValidators
};
