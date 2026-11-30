import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import api from '../api/axios';

const initialValues = {
    first_name: '',
    last_name: '',
    email: '',
    position: '',
    salary: '',
    date_of_joining: '',
    department: ''
};

const allowedImageTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

const maxImageSize = 2 * 1024 * 1024;

export default function AddEmployee() {
    const [values, setValues] = useState(initialValues);
    const [picture, setPicture] = useState(null);
    const [preview, setPreview] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        if (!picture) {
            setPreview('');
            return;
        }

        const previewUrl = URL.createObjectURL(picture);
        setPreview(previewUrl);

        return () => {
            URL.revokeObjectURL(previewUrl);
        };
    }, [picture]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setValues((previous) => ({
            ...previous,
            [name]: value
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: ''
        }));

        setError('');
    };

    const handlePictureChange = (event) => {
        const file = event.target.files?.[0];

        setPicture(null);
        setFieldErrors((previous) => ({
            ...previous,
            profile_picture: ''
        }));

        if (!file) {
            return;
        }

        if (!allowedImageTypes.includes(file.type)) {
            setFieldErrors((previous) => ({
                ...previous,
                profile_picture: 'Choose a JPEG, PNG or WebP image.'
            }));
            event.target.value = '';
            return;
        }

        if (file.size > maxImageSize) {
            setFieldErrors((previous) => ({
                ...previous,
                profile_picture: 'The image must be 2 MB or smaller.'
            }));
            event.target.value = '';
            return;
        }

        setPicture(file);
    };

    const validateForm = () => {
        const errors = {};

        const textFields = {
            first_name: 'First name',
            last_name: 'Last name',
            position: 'Position',
            department: 'Department'
        };

        Object.entries(textFields).forEach(([field, label]) => {
            const value = values[field].trim();

            if (!value || value.length > 100) {
                errors[field] = `${label} must contain 1 to 100 characters.`;
            }
        });

        const email = values.email.trim();

        if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            errors.email = 'Enter a valid email address.';
        }

        const salary = values.salary.trim();

        if (
            !/^\d+(\.\d{1,2})?$/.test(salary) ||
            !Number.isFinite(Number(salary)) ||
            Number(salary) < 0.01
        ) {
            errors.salary =
                'Enter a positive salary with at most two decimal places.';
        }

        const date = values.date_of_joining;
        const parsedDate = new Date(`${date}T00:00:00.000Z`);

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== date
        ) {
            errors.date_of_joining = 'Enter a valid joining date.';
        }

        return errors;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        setError('');

        const errors = validateForm();

        if (fieldErrors.profile_picture) {
            errors.profile_picture = fieldErrors.profile_picture;
        }

        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            setError('Please correct the highlighted fields.');
            return;
        }

        setIsSubmitting(true);

        try {
            const formData = new FormData();

            Object.entries(values).forEach(([field, value]) => {
                formData.append(field, value.trim());
            });

            if (picture) {
                formData.append('profile_picture', picture);
            }

            await api.post('/emp/employees', formData);

            navigate('/employees', {
                replace: true,
                state: {
                    successMessage: 'Employee created successfully.'
                }
            });
        } catch (error) {
            if (error.response?.status === 401) {
                return;
            }

            const data = error.response?.data;

            if (data?.errors?.length) {
                const backendErrors = {};

                data.errors.forEach((item) => {
                    if (item.field && !backendErrors[item.field]) {
                        backendErrors[item.field] = item.message;
                    }
                });

                setFieldErrors(backendErrors);
                setError('Please check the employee details.');
            } else if (error.response?.status === 409) {
                setError('An employee with this email already exists.');
            } else if (error.response?.status === 429) {
                setError('Too many requests. Please try again later.');
            } else if (error.response?.status === 413) {
                setError('The uploaded file is too large.');
            } else {
                setError(
                    error.response
                        ? data?.message || 'Unable to create the employee.'
                        : 'Cannot connect to the server. Please try again.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderField = (name, label, type = 'text') => (
        <div className="form-field">
            <label htmlFor={name}>{label}</label>

            <input
                id={name}
                name={name}
                type={type}
                value={values[name]}
                onChange={handleChange}
                required
                maxLength={
                    type === 'text' ? 100 : type === 'email' ? 254 : undefined
                }
                min={type === 'number' ? '0.01' : undefined}
                step={type === 'number' ? '0.01' : undefined}
                aria-invalid={Boolean(fieldErrors[name])}
                aria-describedby={
                    fieldErrors[name] ? `${name}-error` : undefined
                }
            />

            {fieldErrors[name] && (
                <p className="field-error" id={`${name}-error`}>
                    {fieldErrors[name]}
                </p>
            )}
        </div>
    );

    return (
        <div className="app-shell">
            <nav className="app-navbar" aria-label="Main navigation">
                <div className="navbar-content">
                    <Link className="brand" to="/employees">
                        <span className="brand-mark" aria-hidden="true">
                            EM
                        </span>
                        Employee Manager
                    </Link>

                    <Link to="/employees">Employee directory</Link>
                </div>
            </nav>

            <main className="page-container">
                <header className="page-heading">
                    <p className="eyebrow">Your workspace</p>
                    <h1>Add employee</h1>
                    <p className="page-description">
                        Enter the employee details below. A profile picture is optional.
                    </p>
                </header>

                <section className="panel" aria-labelledby="form-heading">
                    <div className="panel-heading">
                        <h2 id="form-heading">Employee details</h2>
                    </div>

                    <form
                        className="employee-form"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        {error && (
                            <p className="form-alert" role="alert">
                                {error}
                            </p>
                        )}

                        <fieldset
                            className="employee-fieldset"
                            disabled={isSubmitting}
                        >
                            <legend className="visually-hidden">
                                Employee information
                            </legend>

                            <div className="form-grid">
                                {renderField('first_name', 'First name')}
                                {renderField('last_name', 'Last name')}
                                {renderField('email', 'Email', 'email')}
                                {renderField('position', 'Position')}
                                {renderField('salary', 'Annual salary', 'number')}
                                {renderField(
                                    'date_of_joining',
                                    'Date of joining',
                                    'date'
                                )}
                                {renderField('department', 'Department')}
                            </div>

                            <div className="picture-field">
                                <label htmlFor="profile_picture">
                                    Profile picture (optional)
                                </label>

                                <p className="field-help" id="picture-help">
                                    JPEG, PNG or WebP. Maximum size: 2 MB.
                                </p>

                                <input
                                    id="profile_picture"
                                    name="profile_picture"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handlePictureChange}
                                    aria-invalid={Boolean(
                                        fieldErrors.profile_picture
                                    )}
                                    aria-describedby={
                                        fieldErrors.profile_picture
                                            ? 'picture-help picture-error'
                                            : 'picture-help'
                                    }
                                />

                                {fieldErrors.profile_picture && (
                                    <p
                                        className="field-error"
                                        id="picture-error"
                                    >
                                        {fieldErrors.profile_picture}
                                    </p>
                                )}

                                {preview && (
                                    <div className="picture-preview">
                                        <img
                                            src={preview}
                                            alt="Selected employee profile preview"
                                        />
                                        <p>{picture.name}</p>
                                    </div>
                                )}
                            </div>

                            <div className="form-actions">
                                <button
                                    className="button-secondary"
                                    type="button"
                                    onClick={() => navigate('/employees')}
                                >
                                    Cancel
                                </button>

                                <button type="submit">
                                    {isSubmitting
                                        ? 'Creating employee...'
                                        : 'Create employee'}
                                </button>
                            </div>
                        </fieldset>
                    </form>
                </section>
            </main>
        </div>
    );
}