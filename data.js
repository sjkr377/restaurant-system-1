// Instructions: Paste your published Google Sheets CSV URLs here.
// To get the URL: File > Share > Publish to web > Link > (Entire Document or Sheet Name) > Comma-separated values (.csv)
const CATEGORIES_CSV_URL = "https://docs.google.com/spreadsheets/d/14ErnNUOLF_cJe590KYZTV0A1UxRarpRCfzCLLgckM1k/export?format=csv";
const ITEMS_CSV_URL = "https://docs.google.com/spreadsheets/d/1TRi_cqnH25-swgh2H9HV2IYvps3wKCnP8Q8ISDsrS-A/export?format=csv";

// Mock Data Fallback (used if URLs are empty or if fetching fails)
let restaurantData = {
    categories: [],
    items: []
};

/**
 * Fetches and parses CSV data from URLs, overriding the mock data.
 * @returns {Promise<void>} Resolves when data is loaded (or if fallback is used).
 */

// Helper to reliably convert a Google Drive "view" URL into a direct image "download" URL
function convertDriveImageLink(url) {
    if (!url) return '';
    // Check if it's a standard drive link
    const driveRegex = /drive\.google\.com\/file\/d\/([^\/]+)/;
    const match = url.match(driveRegex);
    if (match && match[1]) {
        // Use the thumbnail API instead of /uc to bypass strict CORS/ORB blocking on images
        return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w1000`;
    }
    return url;
}

async function loadRestaurantData() {
    if (!CATEGORIES_CSV_URL || !ITEMS_CSV_URL) {
        console.log("No CSV URLs provided. Using local mock data.");
        return; // Use default hardcoded data
    }

    try {
        const [categoriesResponse, itemsResponse] = await Promise.all([
            fetch(CATEGORIES_CSV_URL),
            fetch(ITEMS_CSV_URL)
        ]);

        if (!categoriesResponse.ok || !itemsResponse.ok) {
            throw new Error(`Failed to fetch CSV data (Status: ${categoriesResponse.status} / ${itemsResponse.status})`);
        }

        const categoriesCsvText = await categoriesResponse.text();
        const itemsCsvText = await itemsResponse.text();

        // Parse Categories
        const parsedCategories = Papa.parse(categoriesCsvText, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true, // Auto-converts number strings (less relevant here, but good practice)
        }).data;

        // Parse Items
        const parsedItems = Papa.parse(itemsCsvText, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true, // IMPORTANT: Auto-converts standard numeric price strings, e.g. "8.50" to 8.5
        }).data;

        // Clean up parsed items to ensure types match app expectations precisely
        // HTML templates turn all arguments into Strings, so if PapaParse converted an id to a Number, strict equality (===) fails.
        const sanitizedCategories = parsedCategories.map(c => ({
            ...c,
            id: String(c.id).trim()
        }));

        const sanitizedItems = parsedItems.map(i => {
            // Price might come with a $ or trailing spaces; clean it up before forcing to Number
            let cleanPrice = i.price;
            if (typeof cleanPrice === 'string') {
                cleanPrice = cleanPrice.replace(/[^0-9.-]+/g, ""); // Strip non-numeric/dot chars
            }

            return {
                ...i,
                id: String(i.id).trim(),
                categoryId: i.categoryId ? String(i.categoryId).trim() : '',
                price: parseFloat(cleanPrice) || 0,
                img: convertDriveImageLink(i.img)
            };
        });

        restaurantData.categories = sanitizedCategories;
        restaurantData.items = sanitizedItems;
        console.log("Successfully loaded restaurant data from CSV.", restaurantData);
    } catch (error) {
        console.error("Error loading CSV files. Falling back to local mock data.", error);
    }
}
