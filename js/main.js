"use strict";

/**
 * Main Application
**/

// Set the elements variables
const siteLogo = document.getElementById("siteLogo");
const content = document.getElementById("content");
const homeLink = document.getElementById("homeLink");
const filtersLink = document.getElementById("filtersLink");
const graphsLink = document.getElementById("graphsLink");
const aboutLink = document.getElementById("aboutLink");

// Set the events
siteLogo.addEventListener('click', loadHomePage);
homeLink.addEventListener('click', loadHomePage);
filtersLink.addEventListener('click', loadFiltersPage);
graphsLink.addEventListener('click', loadGraphsPage);
aboutLink.addEventListener('click', loadAboutPage);

// Loads a page dynamically by fetching HTML content and associated JavaScript
async function loadPage(pageName) {
    try {
        // Printing loading message
        content.innerHTML = '<span style="text-align:center;padding:20px;">Loading...</span>';
        
        // Load page html
        const url = 'pages/' + pageName + '.html';
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`There's an error by loading the page "${pageName}". Status: ${response.status}`);
        }
        const html = await response.text();
        content.innerHTML = html;

        // Make sure there is'nt any other page scripts
        document.getElementById('page-script')?.remove();
        
        // Linking the page javascript (except about page)
        if(pageName !== 'about') {
            const scriptSrc = `js/${pageName}.js`;
            const scriptResponse = await fetch(scriptSrc, { method: 'HEAD' });
            if (scriptResponse.ok) {
                const scriptPromise = new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = scriptSrc;
                    script.id = 'page-script';
                    script.onload = resolve;
                    script.onerror = reject; 
                    document.body.appendChild(script);
                });
                await scriptPromise;
            }
        }

        // Calling to an initial function to make sure DOM loaded first
        // Only call init function if it exists (prevents errors on pages without init functions like 'about')
        const initFuncName = `init_${pageName}`;
        if (typeof window[initFuncName] === 'function') {
            window[initFuncName]();
        }

        // Saving the last loaded page
        localStorage.setItem("lastPage", pageName);

    } catch (error) {
        console.log(error.message);
        content.innerHTML = `Error by loading the page "${pageName}".`;
    }
}

// Functions to load the pages
function loadHomePage() { loadPage('home') }
function loadFiltersPage() { loadPage('filters') }
function loadGraphsPage() { loadPage('graphs') }
function loadAboutPage() { loadPage('about') }

// Load last page if existing or home page if not
function loadLastPage() {
    const lastPage = localStorage.getItem("lastPage");
    lastPage ? loadPage(lastPage) : loadHomePage();
}
loadLastPage();

