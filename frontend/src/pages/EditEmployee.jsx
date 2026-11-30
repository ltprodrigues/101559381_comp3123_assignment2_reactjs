import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import api from '../api/axios';

const fields = [
    ['first_name', 'First name', 'text'],
    ['last_name', 'Last name', 'text'],
    ['email', 'Email', 'email'],
    ['position', 'Position', 'text'],
    ['salary', 'Annual salary', 'number'],
    ['date_of_joining', 'Date of joining', 'date'],
    ['department', 'Department', 'text']
];

export default function EditEmployee() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [values, setValues] = useState(null);
    const [currentPicture, setCurrentPicture] = useState('');
    const [picture, setPicture] = useState(null);
    const [preview, setPreview] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        let active = true;
        const controller = new AbortController();

        const loadEmployee = async () => {
            setIsLoading(true);
            setValues(null);
            setError('');

            try {
                const response = await api.get(
                    `/emp/employees/${encodeURIComponent(id)}`,
                    { signal: controller.signal }
                );

                if (!active) {
                    return;
                }

                const employee = response.data.employee;

                setValues({
                    first_name: employee.first_name,
                    last_name: employee.last_name,
                    email: employee.email,
                    position: employee.position,
                    salary: String(employee.salary),
                    date_of_joining:
                        employee.date_of_joining.slice(0, 10),
                    department: employee.department
                });

                setCurrentPicture(employee.profile_picture || '');
            } catch (error) {
                if (!active || error.code === 'ERR_CANCELED') {
                    return;
                }

                const status = error.response?.status;

                if (status === 401) {
                    return;
                }

                if (status === 403) {
                    setError('You do not have permission to edit this employee.');
                } else if (status === 404) {
                    setError('Employee not found.');
                } else if (status === 400) {
                    setError('The employee ID is invalid.');
                } else {
                    setError(
                        error.response
                            ? 'Unable to load employee details.'
                            : 'Cannot connect to the server. Please try again.'
                    );
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        loadEmployee();

        return () => {
            active = false;
            controller.abort();
        };
    }, [id]);

    useEffect(() => {
        if (!picture) {
            setPreview('');
            return;
        }

        const url = URL.createObjectURL(picture);
        setPreview(url);

        return () => URL.revokeObjectURL(url);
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

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        let message = '';

        if (!allowedTypes.includes(file.type)) {
            message = 'Choose a JPEG, PNG or WebP image.';
        } else if (file.size > 2 * 1024 * 1024) {
            message = 'The image must be 2 MB or smaller.';
        }

        if (message) {
            setFieldErrors((previous) => ({
                ...previous,
                profile_picture: message
            }));
            event.target.value = '';
            return;
        }

        setPicture(file);
    };

    const validateForm = () => {
        const errors = {};

        fields.forEach(([name, label, type]) => {
            if (type === 'text') {
                const value = values[name].trim();

                if (!value || value.length > 100) {
                    errors[name] =
                        `${label} must contain 1 to 100 characters.`;
                }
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

        if (fieldErrors.profile_picture) {
            errors.profile_picture = fieldErrors.profile_picture;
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
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            setError('Please correct the highlighted fields.');
            return;
        }

        setIsSubmitting(true);

        try {
            const formData = new FormData();

            Object.entries(values).forEach(([name, value]) => {
                formData.append(name, value.trim());
            });

            if (picture) {
                formData.append('profile_picture', picture);
            }

            await api.put(
                `/emp/employees/${encodeURIComponent(id)}`,
                formData
            );

            navigate(`/employees/${id}`, {
                replace: true,
                state: {
                    successMessage: 'Employee updated successfully.'
                }
            });
        } catch (error) {
            const status = error.response?.status;
            const data = error.response?.data;

            if (status === 401) {
                return;
            }

            if (data?.errors?.length) {
                const errors = {};

                data.errors.forEach((item) => {
                    if (item.field && !errors[item.field]) {
                        errors[item.field] = item.message;
                    }
                });

                setFieldErrors(errors);
                setError('Please check the employee details.');
            } else if (status === 403) {
                setError('You do not have permission to edit this employee.');
            } else if (status === 404) {
                setError('Employee not found.');
            } else if (status === 409) {
                setError('An employee with this email already exists.');
            } else if (status === 429) {
                setError('Too many requests. Please try again later.');
            } else if (status === 413) {
                setError('The uploaded file is too large.');
            } else {
                setError(
                    error.response
                        ? data?.message || 'Unable to update the employee.'
                        : 'Cannot connect to the server. Please try again.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const displayedPicture = preview || currentPicture;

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
                    <h1>Edit employee</h1>
                    <p className="page-description">
                        Update employee details or replace the profile picture.
                    </p>
                </header>

                <section className="panel" aria-label="Edit employee">
                    <div className="panel-heading">
                        <h2>Employee details</h2>
                    </div>

                    {isLoading && (
                        <div className="state-message" role="status">
                            <p>Loading employee details...</p>
                        </div>
                    )}

                    {error && (
                        <p className="alert-error" role="alert">
                            {error}
                        </p>
                    )}

                    {!isLoading && values && (
                        <form
                            className="employee-form"
                            onSubmit={handleSubmit}
                            noValidate
                        >
                            <fieldset
                                className="employee-fieldset"
                                disabled={isSubmitting}
                            >
                                <legend className="visually-hidden">
                                    Employee information
                                </legend>

                                <div className="form-grid">
                                    {fields.map(([name, label, type]) => (
                                        <div className="form-field" key={name}>
                                            <label htmlFor={name}>
                                                {label}
                                            </label>

                                            <input
                                                id={name}
                                                name={name}
                                                type={type}
                                                value={values[name]}
                                                onChange={handleChange}
                                                required
                                                maxLength={
                                                    type === 'text'
                                                        ? 100
                                                        : type === 'email'
                                                            ? 254
                                                            : undefined
                                                }
                                                min={
                                                    type === 'number'
                                                        ? '0.01'
                                                        : undefined
                                                }
                                                step={
                                                    type === 'number'
                                                        ? '0.01'
                                                        : undefined
                                                }
                                                aria-invalid={Boolean(
                                                    fieldErrors[name]
                                                )}
                                                aria-describedby={
                                                    fieldErrors[name]
                                                        ? `${name}-error`
                                                        : undefined
                                                }
                                            />

                                            {fieldErrors[name] && (
                                                <p
                                                    className="field-error"
                                                    id={`${name}-error`}
                                                >
                                                    {fieldErrors[name]}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <div className="picture-field">
                                    <label htmlFor="profile_picture">
                                        Replace profile picture (optional)
                                    </label>

                                    <p
                                        className="field-help"
                                        id="picture-help"
                                    >
                                        JPEG, PNG or WebP, up to 2 MB.
                                        Leave this empty to keep the current picture.
                                    </p>

                                    <input
                                        id="profile_picture"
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

                                    {displayedPicture && (
                                        <div className="picture-preview">
                                            <img
                                                key={displayedPicture}
                                                src={displayedPicture}
                                                alt="Employee profile preview"
                                                onError={(event) => {
                                                    event.currentTarget.style.display =
                                                        'none';
                                                }}
                                            />
                                            <p>
                                                {picture
                                                    ? picture.name
                                                    : 'Current profile picture'}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="form-actions">
                                    <button
                                        className="button-secondary"
                                        type="button"
                                        onClick={() =>
                                            navigate(`/employees/${id}`)
                                        }
                                    >
                                        Cancel
                                    </button>

                                    <button type="submit">
                                        {isSubmitting
                                            ? 'Saving changes...'
                                            : 'Save changes'}
                                    </button>
                                </div>
                            </fieldset>
                        </form>
                    )}
                </section>

                <Link to="/employees">← Back to employees</Link>
            </main>
        </div>
    );
}