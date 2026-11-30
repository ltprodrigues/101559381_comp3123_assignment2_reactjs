const Employee = require('../models/Employee');
const logger = require('../utils/logger');

const {
    uploadProfilePicture,
    deleteProfilePicture
} = require('../services/profilePictureService');

const removePictureSafely = async (publicId) => {
    if (!publicId) {
        return;
    }

    try {
        await deleteProfilePicture(publicId);
    } catch {
        logger.error('Profile picture cleanup failed');
    }
};

const publicEmployee = (employee) => {
    const data = employee.toObject();
    delete data.profile_picture_public_id;
    return data;
};

const logOwnershipDenied = (request, employee) => {
    logger.warn('Employee ownership denied', {
        userId: request.user._id.toString(),
        employeeId: employee._id.toString(),
        method: request.method,
        path: request.path
    });
};

const createEmployee = async (request, response, next) => {
    let uploadedPicture;
    let saved = false;

    try {
        const {
            first_name,
            last_name,
            email,
            position,
            salary,
            date_of_joining,
            department
        } = request.body;

        if (request.file) {
            uploadedPicture = await uploadProfilePicture(request.file);
        }

        const employee = await Employee.create({
            first_name,
            last_name,
            email,
            position,
            salary,
            date_of_joining,
            department,
            user: request.user._id,
            profile_picture: uploadedPicture?.url || null,
            profile_picture_public_id: uploadedPicture?.publicId || null
        });

        saved = true;

        return response.status(201).json({
            status: 'success',
            message: 'Employee created successfully',
            employee: publicEmployee(employee)
        });
    } catch (error) {
        if (!saved && uploadedPicture) {
            await removePictureSafely(uploadedPicture.publicId);
        }

        next(error);
    }
};

const getEmployees = async (request, response, next) => {
    try {
        const employees = await Employee.find({
            user: request.user._id
        });

        return response.status(200).json({
            status: 'success',
            count: employees.length,
            employees
        });
    } catch (error) {
        next(error);
    }
};

const getEmployeeById = async (request, response, next) => {
    try {
        const employee = await Employee.findById(request.params.eid);

        if (!employee) {
            return response.status(404).json({
                status: 'error',
                message: 'Employee not found'
            });
        }

        if (!employee.user.equals(request.user._id)) {
            logOwnershipDenied(request, employee);

            return response.status(403).json({
                status: 'error',
                message: 'You cannot access this employee'
            });
        }

        return response.status(200).json({
            status: 'success',
            employee
        });
    } catch (error) {
        next(error);
    }
};

const updateEmployee = async (request, response, next) => {
    let uploadedPicture;
    let saved = false;

    try {
        const employee = await Employee.findById(
            request.params.eid
        ).select('+profile_picture_public_id');

        if (!employee) {
            return response.status(404).json({
                status: 'error',
                message: 'Employee not found'
            });
        }

        if (!employee.user.equals(request.user._id)) {
            logOwnershipDenied(request, employee);

            return response.status(403).json({
                status: 'error',
                message: 'You cannot update this employee'
            });
        }

        const {
            first_name,
            last_name,
            email,
            position,
            salary,
            date_of_joining,
            department
        } = request.body;

        const previousPictureId = employee.profile_picture_public_id;

        employee.set({
            first_name,
            last_name,
            email,
            position,
            salary,
            date_of_joining,
            department
        });

        if (request.file) {
            uploadedPicture = await uploadProfilePicture(request.file);

            employee.profile_picture = uploadedPicture.url;
            employee.profile_picture_public_id = uploadedPicture.publicId;
        }

        await employee.save();
        saved = true;

        if (uploadedPicture) {
            await removePictureSafely(previousPictureId);
        }

        return response.status(200).json({
            status: 'success',
            message: 'Employee updated successfully',
            employee: publicEmployee(employee)
        });
    } catch (error) {
        if (!saved && uploadedPicture) {
            await removePictureSafely(uploadedPicture.publicId);
        }

        next(error);
    }
};

const deleteEmployee = async (request, response, next) => {
    try {
        const employee = await Employee.findById(
            request.query.eid
        ).select('+profile_picture_public_id');

        if (!employee) {
            return response.status(404).json({
                status: 'error',
                message: 'Employee not found'
            });
        }

        if (!employee.user.equals(request.user._id)) {
            logOwnershipDenied(request, employee);

            return response.status(403).json({
                status: 'error',
                message: 'You cannot delete this employee'
            });
        }

        await Employee.deleteOne({
            _id: employee._id,
            user: request.user._id
        });

        await removePictureSafely(employee.profile_picture_public_id);

        return response.status(204).send();
    } catch (error) {
        next(error);
    }
};

const searchEmployees = async (request, response, next) => {
    try {
        const { department, position } = request.query;

        const escapeRegex = (value) =>
            value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const filter = {
            user: request.user._id
        };

        if (department !== undefined) {
            filter.department = {
                $regex: escapeRegex(department),
                $options: 'i'
            };
        }

        if (position !== undefined) {
            filter.position = {
                $regex: escapeRegex(position),
                $options: 'i'
            };
        }

        const employees = await Employee.find(filter);

        return response.status(200).json({
            status: 'success',
            count: employees.length,
            employees
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createEmployee,
    getEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    searchEmployees
};