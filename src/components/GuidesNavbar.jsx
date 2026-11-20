import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import profile from "../images/profile.jpg";
import logo from "../images/logoOnly.png";
import { db } from "../firebase.js";
import { doc, onSnapshot, getDoc } from "firebase/firestore";

export default function Navbar() {
    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [profilePic, setProfilePic] = useState(profile);

    useEffect(() => {
        const uid = localStorage.getItem("user_uid");
        if (!uid) return;
        const ref = doc(db, "users", uid);
        (async () => {
            const snap = await getDoc(ref);
            if (snap.exists() && snap.data().image) setProfilePic(snap.data().image);
        })();
        const unsub = onSnapshot(ref, (snap) => {
            if (snap.exists() && snap.data().image) setProfilePic(snap.data().image);
        });
        return () => unsub();
    }, []);

    const toggleDropdown = () => {
        setDropdownVisible(!dropdownVisible);
    };

    return (
        <>
            <div className="userdash-topnav">
                <div className="userdash-logo">
                            <img src={logo} alt="Logo" style={{ width: '145px', height: '50px', objectFit: 'contain' }} />
                </div>

                <div className="userdash-topnav-buttons">
                    <button className="userdash-topnav-home">Home</button>
                    <Link to='/crop-records'>
                        <button className="userdash-topnav-croprecords">Crop Records</button>
                    </Link>
                    <Link to='/lots'>
                        <button className="userdash-topnav-lots">Lots</button>
                    </Link>
                    <Link to='/guides'>
                        <button className="userdash-topnav-guides">Guides and Techniques</button>
                    </Link>
                </div>

                <div className="userdash-topnav-profile">
                    <img src={profilePic} alt="Profile" onClick={toggleDropdown} />
                    {dropdownVisible && (
                        <div className="userdash-dropdown">
                            <Link to="/profile">Profile</Link>
                            <Link to="/userlogin">Logout</Link>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
