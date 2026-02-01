import React from 'react';
import LoginSection from '../components/LoginSection';
import '../App.css';

const Home = () => {
    return (
        <div className="home">
            <header>
                <h1>Connected Drive</h1>
            </header>
            <main>
                <p>Welcome to the Connected Drive Frontend.</p>
                <LoginSection />
            </main>
        </div>
    );
};

export default Home;
