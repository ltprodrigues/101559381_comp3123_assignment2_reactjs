import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import api from '../api/axios';

const salaryFormatter = new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD'
});

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    dateStyle: 'long',
    timeZone: 'UTC'
});

export default function EmployeeDetails() {
    const { id } = useParams();

    const [employee, setEmployee] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const controller = new AbortController();

        const loadEmployee = async () => {
            setIsLoading(true);
            setEmployee(null);
            setError('');

            try {
                const response = await api.get(
                    `/emp/employees/${encodeURIComponent(id)}`,
                    { signal: controller.signal }
                );

                if (active) {
                    setEmployee(response.data.employee);
                }
            } catch (error) {
                if (!active || error.code === 'ERR_CANCELED') {
                    return;
                }

                const status = error.response?.status;

                if (status === 401) {
                    return;
                }

                if (status === 403) {
                    setError('You do not have permission to view this employee.');
                } else if (status === 404) {
                    setError('Employee not found.');
                } else if (status === 400) {
                    setError('The employee ID is invalid.');
                } else if (status === 429) {
                    setError('Too many requests. Please try again later.');
                } else {
                    setError(
                        error.response
                            ? 'Unable to load employee details. Please try again.'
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

    const joiningDate = employee?.date_of_joining
        ? new Date(employee.date_of_joining)
        : null;

    const formattedDate =
        joiningDate && !Number.isNaN(joiningDate.getTime())
            ? dateFormatter.format(joiningDate)
            : 'Not provided';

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
                    <h1>Employee details</h1>
                    <p className="page-description">
                        View employee information and contact details.
                    </p>
                </header>

                <section
                    className="panel"
                    aria-label="Employee details"
                    aria-busy={isLoading}
                >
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

                    {!isLoading && !error && employee && (
                        <div className="employee-details">
                            <div className="employee-profile">
                                <div className="employee-avatar employee-avatar-large">
                                    <span aria-hidden="true">
                                        {employee.first_name?.charAt(0)}
                                        {employee.last_name?.charAt(0)}
                                    </span>

                                    {employee.profile_picture && (
                                        <img
                                            key={employee.profile_picture}
                                            src={employee.profile_picture}
                                            alt={`Profile of ${employee.first_name} ${employee.last_name}`}
                                            onError={(event) => {
                                                event.currentTarget.style.display =
                                                    'none';
                                            }}
                                        />
                                    )}
                                </div>

                                <div>
                                    <h2>
                                        {employee.first_name}{' '}
                                        {employee.last_name}
                                    </h2>
                                    <p>{employee.position}</p>
                                    <span className="department-badge">
                                        {employee.department}
                                    </span>
                                        <div style={{ marginTop: '16px' }}>
                                            <Link
                                                className="button-link"
                                                to={`/employees/${employee._id}/edit`}
                                            >
                                                Edit employee
                                            </Link>
                                        </div>
                                </div>
                            </div>

                            <dl className="details-grid">
                                <div>
                                    <dt>Employee ID</dt>
                                    <dd>{employee._id}</dd>
                                </div>

                                <div>
                                    <dt>Email</dt>
                                    <dd>
                                        <a href={`mailto:${employee.email}`}>
                                            {employee.email}
                                        </a>
                                    </dd>
                                </div>

                                <div>
                                    <dt>First name</dt>
                                    <dd>{employee.first_name}</dd>
                                </div>

                                <div>
                                    <dt>Last name</dt>
                                    <dd>{employee.last_name}</dd>
                                </div>

                                <div>
                                    <dt>Position</dt>
                                    <dd>{employee.position}</dd>
                                </div>

                                <div>
                                    <dt>Department</dt>
                                    <dd>{employee.department}</dd>
                                </div>

                                <div>
                                    <dt>Annual salary</dt>
                                    <dd>
                                        {salaryFormatter.format(
                                            Number(employee.salary)
                                        )}
                                    </dd>
                                </div>

                                <div>
                                    <dt>Date of joining</dt>
                                    <dd>{formattedDate}</dd>
                                </div>
                            </dl>
                        </div>
                    )}
                </section>

                <Link to="/employees">← Back to employees</Link>
            </main>
        </div>
    );
}