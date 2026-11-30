import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

export default function Employees() {
    const [employees, setEmployees] = useState([]);
    const [department, setDepartment] = useState('');
    const [position, setPosition] = useState('');
    const [searchFilters, setSearchFilters] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [deleteError, setDeleteError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const { logout } = useContext(AuthContext);
    const navigate = useNavigate();

    useEffect(() => {
        let active = true;
        const controller = new AbortController();

        const loadEmployees = async () => {
            setIsLoading(true);
            setError('');

            try {
                const endpoint = searchFilters
                    ? '/emp/employees/search'
                    : '/emp/employees';

                const response = await api.get(endpoint, {
                    params: searchFilters || {},
                    signal: controller.signal
                });

                if (active) {
                    setEmployees(response.data.employees);
                }
            } catch (error) {
                if (!active || error.code === 'ERR_CANCELED') {
                    return;
                }

                if (error.response?.status === 401) {
                    return;
                }

                const data = error.response?.data;

                if (data?.errors?.length) {
                    setError(
                        data.errors.map((item) => item.message).join(' ')
                    );
                } else if (error.response?.status === 429) {
                    setError('Too many requests. Please try again later.');
                } else {
                    setError(
                        error.response
                            ? data?.message || 'Unable to load employees.'
                            : 'Cannot connect to the server. Please try again.'
                    );
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        loadEmployees();

        return () => {
            active = false;
            controller.abort();
        };
    }, [searchFilters]);

    const handleSearch = (event) => {
        event.preventDefault();

        const filters = {};

        if (department.trim()) {
            filters.department = department.trim();
        }

        if (position.trim()) {
            filters.position = position.trim();
        }

        setDeleteError('');
        setSuccessMessage('');
        setSearchFilters(
            Object.keys(filters).length > 0 ? filters : null
        );
    };

    const handleClear = () => {
        setDepartment('');
        setPosition('');
        setDeleteError('');
        setSuccessMessage('');
        setSearchFilters(null);
    };

    const handleDelete = async (employee) => {
        if (deletingId) {
            return;
        }

        const fullName =
            `${employee.first_name} ${employee.last_name}`;

        const confirmed = window.confirm(
            `Are you sure you want to delete ${fullName}? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setDeletingId(employee._id);
        setDeleteError('');
        setSuccessMessage('');

        try {
            await api.delete('/emp/employees', {
                params: {
                    eid: employee._id
                }
            });

            setEmployees((currentEmployees) =>
                currentEmployees.filter(
                    (item) => item._id !== employee._id
                )
            );

            setSuccessMessage(
                `${fullName} was deleted successfully.`
            );
        } catch (error) {
            if (error.response?.status === 401) {
                return;
            }

            const data = error.response?.data;

            if (data?.errors?.length) {
                setDeleteError(
                    data.errors.map((item) => item.message).join(' ')
                );
            } else if (error.response?.status === 429) {
                setDeleteError(
                    'Too many requests. Please try again later.'
                );
            } else {
                setDeleteError(
                    error.response
                        ? data?.message || 'Unable to delete this employee.'
                        : 'Cannot connect to the server. Please try again.'
                );
            }
        } finally {
            setDeletingId(null);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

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

                    <button
                        className="button-secondary"
                        type="button"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                </div>
            </nav>

            <main className="page-container">
                <header className="page-heading directory-heading">
                    <div>
                        <p className="eyebrow">Your workspace</p>
                        <h1>Employees</h1>
                        <p className="page-description">
                            View your employees and search by department or position.
                        </p>
                    </div>

                    <Link className="button-link" to="/employees/add">
                        + Add Employee
                    </Link>
                </header>

                <section className="panel" aria-labelledby="search-heading">
                    <div className="panel-heading">
                        <h2 id="search-heading">Search employees</h2>
                    </div>

                    <form className="search-form" onSubmit={handleSearch}>
                        <div>
                            <label htmlFor="search-department">
                                Department
                            </label>
                            <input
                                id="search-department"
                                name="department"
                                type="text"
                                placeholder="e.g. Engineering"
                                maxLength={100}
                                value={department}
                                onChange={(event) =>
                                    setDepartment(event.target.value)
                                }
                            />
                        </div>

                        <div>
                            <label htmlFor="search-position">
                                Position
                            </label>
                            <input
                                id="search-position"
                                name="position"
                                type="text"
                                placeholder="e.g. Developer"
                                maxLength={100}
                                value={position}
                                onChange={(event) =>
                                    setPosition(event.target.value)
                                }
                            />
                        </div>

                        <div className="search-actions">
                            <button
                                type="submit"
                                disabled={isLoading || deletingId !== null}
                            >
                                Search
                            </button>

                            <button
                                className="button-secondary"
                                type="button"
                                onClick={handleClear}
                                disabled={isLoading || deletingId !== null}
                            >
                                Clear
                            </button>
                        </div>
                    </form>
                </section>

                <section
                    className="panel"
                    aria-labelledby="directory-heading"
                    aria-busy={isLoading || deletingId !== null}
                >
                    <div className="panel-heading">
                        <h2 id="directory-heading">
                            {searchFilters ? 'Search results' : 'Employee directory'}
                        </h2>

                        {!isLoading && !error && (
                            <p className="result-count" role="status">
                                {employees.length}{' '}
                                {employees.length === 1 ? 'employee' : 'employees'}
                                {searchFilters ? ' found' : ' total'}
                            </p>
                        )}
                    </div>

                    {successMessage && (
                        <p role="status">
                            {successMessage}
                        </p>
                    )}

                    {deleteError && (
                        <p className="alert-error" role="alert">
                            {deleteError}
                        </p>
                    )}

                    {isLoading && (
                        <div className="state-message" role="status">
                            <p>Loading employees...</p>
                        </div>
                    )}

                    {error && (
                        <p className="alert-error" role="alert">
                            {error}
                        </p>
                    )}

                    {!isLoading && !error && employees.length === 0 && (
                        <div className="state-message" role="status">
                            <h2>
                                {searchFilters
                                    ? 'No matching employees'
                                    : 'No employees yet'}
                            </h2>
                            <p>
                                {searchFilters
                                    ? 'Try another department or position, or clear your search.'
                                    : 'Employees you create will appear here.'}
                            </p>
                        </div>
                    )}

                    {!isLoading && !error && employees.length > 0 && (
                        <div className="table-container">
                            <table className="employee-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Photo</th>
                                        <th scope="col">Name</th>
                                        <th scope="col">Position</th>
                                        <th scope="col">Department</th>
                                        <th scope="col">Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {employees.map((employee) => (
                                        <tr key={employee._id}>
                                            <td>
                                                <div className="employee-avatar">
                                                    <span aria-hidden="true">
                                                        {employee.first_name?.charAt(0)}
                                                        {employee.last_name?.charAt(0)}
                                                    </span>

                                                    {employee.profile_picture && (
                                                        <img
                                                            src={employee.profile_picture}
                                                            alt={`Profile of ${employee.first_name} ${employee.last_name}`}
                                                            loading="lazy"
                                                            onError={(event) => {
                                                                event.currentTarget.style.display = 'none';
                                                            }}
                                                        />
                                                    )}
                                                </div>
                                            </td>

                                            <td className="employee-name">
                                                {employee.first_name}{' '}
                                                {employee.last_name}
                                            </td>
                                            <td>{employee.position}</td>
                                            <td>
                                                <span className="department-badge">
                                                    {employee.department}
                                                </span>
                                            </td>

                                            <td>
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '12px',
                                                        flexWrap: 'wrap'
                                                    }}
                                                >
                                                    <Link
                                                        className="table-action"
                                                        to={`/employees/${employee._id}`}
                                                        aria-label={`View ${employee.first_name} ${employee.last_name}`}
                                                    >
                                                        View
                                                    </Link>

                                                    <button
                                                        className="button-secondary"
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(employee)
                                                        }
                                                        disabled={deletingId !== null}
                                                        aria-label={`Delete ${employee.first_name} ${employee.last_name}`}
                                                    >
                                                        {deletingId === employee._id
                                                            ? 'Deleting...'
                                                            : 'Delete'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}