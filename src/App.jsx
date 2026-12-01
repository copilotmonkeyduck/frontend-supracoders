import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function apiFetch(path, options = {}) {
        const response = await fetch(`${API_URL}${path}`, {
                credentials: "include",
                headers: { "Content-Type": "application/json", ...(options.headers || {}) },
                ...options,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
                throw new Error(data.error || `Request failed (${response.status})`);
        }
        return data;
}

function Navigation({ user, navigate, onLogout }) {
        return (
                <nav className="navbar">
                        <div className="navbar-links">
                                <button className="nav-button" onClick={() => navigate("/")}>
                                        Records
                                </button>
                                {user ? (
                                        <>
                                                <button className="nav-button" onClick={() => navigate("/my-records")}>
                                                        My Records
                                                </button>
                                                <button className="nav-button" onClick={() => navigate("/records/new")}>
                                                        New Record
                                                </button>
                                                <span>{user.username}</span>
                                                <button className="nav-button" onClick={onLogout}>
                                                        Logout
                                                </button>
                                        </>
                                ) : (
                                        <>
                                                <button className="nav-button" onClick={() => navigate("/login")}>
                                                        Login
                                                </button>
                                                <button className="nav-button" onClick={() => navigate("/register")}>
                                                        Register
                                                </button>
                                        </>
                                )}
                        </div>
                </nav>
        );
}

function RecordList({ title, endpoint, navigate }) {
        const [records, setRecords] = useState([]);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState("");

        useEffect(() => {
                setLoading(true);
                setError("");
                apiFetch(endpoint)
                        .then((data) => setRecords(data.records || []))
                        .catch((err) => setError(err.message))
                        .finally(() => setLoading(false));
        }, [endpoint]);

        return (
                <div>
                        <h1>{title}</h1>
                        {error && <div className="error-box">{error}</div>}
                        {loading ? (
                                <p>Loading records...</p>
                        ) : records.length === 0 ? (
                                <div className="card">No records yet.</div>
                        ) : (
                                records.map((record) => {
                                        const summary =
                                                record.description.length > 100
                                                        ? record.description.slice(0, 100) + "..."
                                                        : record.description;
                                        return (
                                                <div className="card" key={record.id}>
                                                        <button
                                                                className="record-link"
                                                                onClick={() => navigate(`/records/${record.id}`)}
                                                        >
                                                                {record.name}
                                                        </button>
                                                        <p>{summary}</p>
                                                        <div className="meta">
                                                                Quantity: <strong>{record.quantity}</strong> · Owner: {record.owner_username}
                                                        </div>
                                                </div>
                                        );
                                })
                        )}
                </div>
        );
}

function RecordDetail({ recordId, user, navigate }) {
        const [record, setRecord] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState("");
        const [editing, setEditing] = useState(false);

        const [name, setName] = useState("");
        const [description, setDescription] = useState("");
        const [quantity, setQuantity] = useState(0);

        useEffect(() => {
                setLoading(true);
                setError("");
                setEditing(false);
                apiFetch(`/api/records/${recordId}`)
                        .then((data) => {
                                setRecord(data.record);
                                setName(data.record.name);
                                setDescription(data.record.description);
                                setQuantity(data.record.quantity);
                        })
                        .catch((err) => setError(err.message))
                        .finally(() => setLoading(false));
        }, [recordId]);

        const isOwner = Boolean(user && record && user.id === record.user_id);

        async function handleSave(event) {
                event.preventDefault();
                setError("");
                try {
                        const data = await apiFetch(`/api/records/${recordId}`, {
                                method: "PATCH",
                                body: JSON.stringify({ name, description, quantity: Number(quantity) }),
                        });
                        setRecord(data.record);
                        setEditing(false);
                } catch (err) {
                        setError(err.message);
                }
        }

        async function handleDelete() {
                setError("");
                try {
                        await apiFetch(`/api/records/${recordId}`, { method: "DELETE" });
                        navigate("/my-records");
                } catch (err) {
                        setError(err.message);
                }
        }

        if (loading) return <p>Loading record...</p>;
        if (!record) return <div className="error-box">{error || "Record not found."}</div>;

        return (
                <div className="card">
                        {error && <div className="error-box">{error}</div>}
                        {editing && isOwner ? (
                                <form onSubmit={handleSave}>
                                        <h2>Edit Record</h2>
                                        <div className="field">
                                                <label>Name</label>
                                                <input value={name} onChange={(e) => setName(e.target.value)} required />
                                        </div>
                                        <div className="field">
                                                <label>Description</label>
                                                <textarea
                                                        value={description}
                                                        onChange={(e) => setDescription(e.target.value)}
                                                        required
                                                />
                                        </div>
                                        <div className="field">
                                                <label>Quantity</label>
                                                <input
                                                        type="number"
                                                        min="0"
                                                        value={quantity}
                                                        onChange={(e) => setQuantity(e.target.value)}
                                                        required
                                                />
                                        </div>
                                        <div className="actions">
                                                <button className="button" type="submit">
                                                        Save
                                                </button>
                                                <button
                                                        className="button"
                                                        type="button"
                                                        onClick={() => setEditing(false)}
                                                >
                                                        Cancel
                                                </button>
                                        </div>
                                </form>
                        ) : (
                                <>
                                        <h1>{record.name}</h1>
                                        <p>{record.description}</p>
                                        <div className="meta">
                                                Quantity: <strong>{record.quantity}</strong> · Owner: {record.owner_username}
                                        </div>
                                        <div className="actions">
                                                {isOwner && (
                                                        <>
                                                                <button
                                                                        className="button"
                                                                        onClick={() => {
                                                                                setName(record.name);
                                                                                setDescription(record.description);
                                                                                setQuantity(record.quantity);
                                                                                setEditing(true);
                                                                        }}
                                                                >
                                                                        Edit
                                                                </button>
                                                                <button className="button" onClick={handleDelete}>
                                                                        Delete
                                                                </button>
                                                        </>
                                                )}
                                                <button className="button" onClick={() => navigate("/")}>
                                                        Back
                                                </button>
                                        </div>
                                </>
                        )}
                </div>
        );
}

function CreateRecord({ user, navigate }) {
        const [name, setName] = useState("");
        const [description, setDescription] = useState("");
        const [quantity, setQuantity] = useState(1);
        const [error, setError] = useState("");

        useEffect(() => {
                if (!user) navigate("/login");
        }, [user, navigate]);

        async function handleSubmit(event) {
                event.preventDefault();
                setError("");
                try {
                        await apiFetch("/api/records", {
                                method: "POST",
                                body: JSON.stringify({ name, description, quantity: Number(quantity) }),
                        });
                        navigate("/my-records");
                } catch (err) {
                        setError(err.message);
                }
        }

        if (!user) return null;

        return (
                <div className="card">
                        <h1>New Record</h1>
                        {error && <div className="error-box">{error}</div>}
                        <form onSubmit={handleSubmit}>
                                <div className="field">
                                        <label>Name</label>
                                        <input value={name} onChange={(e) => setName(e.target.value)} required />
                                </div>
                                <div className="field">
                                        <label>Description</label>
                                        <textarea
                                                value={description}
                                                onChange={(e) => setDescription(e.target.value)}
                                                required
                                        />
                                </div>
                                <div className="field">
                                        <label>Quantity</label>
                                        <input
                                                type="number"
                                                min="0"
                                                value={quantity}
                                                onChange={(e) => setQuantity(e.target.value)}
                                                required
                                        />
                                </div>
                                <div className="actions">
                                        <button className="button" type="submit">
                                                Create
                                        </button>
                                        <button
                                                className="button"
                                                type="button"
                                                onClick={() => navigate("/my-records")}
                                        >
                                                Cancel
                                        </button>
                                </div>
                        </form>
                </div>
        );
}

function AuthForm({ isRegister, onAuthSuccess, navigate }) {
        const [firstName, setFirstName] = useState("");
        const [lastName, setLastName] = useState("");
        const [username, setUsername] = useState("");
        const [password, setPassword] = useState("");
        const [error, setError] = useState("");

        async function handleSubmit(event) {
                event.preventDefault();
                setError("");
                const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
                const payload = isRegister
                        ? { first_name: firstName, last_name: lastName, username, password }
                        : { username, password };
                try {
                        const data = await apiFetch(endpoint, {
                                method: "POST",
                                body: JSON.stringify(payload),
                        });
                        onAuthSuccess(data.user);
                        navigate("/my-records");
                } catch (err) {
                        setError(err.message);
                }
        }

        return (
                <div className="card">
                        <h1>{isRegister ? "Register" : "Login"}</h1>
                        {error && <div className="error-box">{error}</div>}
                        <form onSubmit={handleSubmit}>
                                {isRegister && (
                                        <>
                                                <div className="field">
                                                        <label>First Name</label>
                                                        <input
                                                                value={firstName}
                                                                onChange={(e) => setFirstName(e.target.value)}
                                                                required
                                                        />
                                                </div>
                                                <div className="field">
                                                        <label>Last Name</label>
                                                        <input
                                                                value={lastName}
                                                                onChange={(e) => setLastName(e.target.value)}
                                                                required
                                                        />
                                                </div>
                                        </>
                                )}
                                <div className="field">
                                        <label>Username</label>
                                        <input
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                required
                                        />
                                </div>
                                <div className="field">
                                        <label>Password</label>
                                        <input
                                                type="password"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                required
                                        />
                                </div>
                                <div className="actions">
                                        <button className="button" type="submit">
                                                {isRegister ? "Create Account" : "Log In"}
                                        </button>
                                </div>
                        </form>
                </div>
        );
}

export default function App() {
        const [path, setPath] = useState(window.location.pathname);
        const [user, setUser] = useState(null);
        const [ready, setReady] = useState(false);

        function navigate(nextPath) {
                if (nextPath !== window.location.pathname) {
                        window.history.pushState({}, "", nextPath);
                }
                setPath(nextPath);
        }

        useEffect(() => {
                const onPop = () => setPath(window.location.pathname);
                window.addEventListener("popstate", onPop);
                return () => window.removeEventListener("popstate", onPop);
        }, []);

        useEffect(() => {
                apiFetch("/api/auth/me")
                        .then((data) => setUser(data.user || null))
                        .catch(() => setUser(null))
                        .finally(() => setReady(true));
        }, []);

        async function handleLogout() {
                await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                setUser(null);
                navigate("/");
        }

        function renderPage() {
                if (!ready) return <p>Loading...</p>;
                if (path === "/login") {
                        return <AuthForm isRegister={false} onAuthSuccess={setUser} navigate={navigate} />;
                }
                if (path === "/register") {
                        return <AuthForm isRegister={true} onAuthSuccess={setUser} navigate={navigate} />;
                }
                if (path === "/my-records") {
                        if (!user) {
                                return <AuthForm isRegister={false} onAuthSuccess={setUser} navigate={navigate} />;
                        }
                        return <RecordList title="My Records" endpoint="/api/records/mine" navigate={navigate} />;
                }
                if (path === "/records/new") {
                        return <CreateRecord user={user} navigate={navigate} />;
                }
                const detailMatch = path.match(/^\/records\/(\d+)$/);
                if (detailMatch) {
                        return <RecordDetail recordId={detailMatch[1]} user={user} navigate={navigate} />;
                }
                return <RecordList title="Records" endpoint="/api/records" navigate={navigate} />;
        }

        return (
                <>
                        <Navigation user={user} navigate={navigate} onLogout={handleLogout} />
                        <main className="container">{renderPage()}</main>
                </>
        );
}
