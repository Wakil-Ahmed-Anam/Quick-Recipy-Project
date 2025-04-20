// DOM Elements
const ingredientInput = document.getElementById('ingredientInput');
const findRecipesBtn = document.getElementById('findRecipes');
const recipesList = document.getElementById('recipesList');
const startTimerBtn = document.getElementById('startTimer');
const pauseTimerBtn = document.getElementById('pauseTimer');
const resetTimerBtn = document.getElementById('resetTimer');
const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');

// Timer variables
let timerInterval;
let totalSeconds = 0;
let isTimerRunning = false;

// Add sample recipes array at the top
const sampleRecipes = [
    {
        name: "Chicken Stir-Fry",
        ingredients: ["chicken breast", "vegetables", "soy sauce", "garlic"],
        instructions: "1. Cut chicken into strips\n2. Sauté garlic\n3. Add vegetables and chicken\n4. Stir-fry with soy sauce",
        cookTime: "20 mins",
        image: "https://www.themealdb.com/images/ingredients/chicken.png"
    },
    {
        name: "Pasta Carbonara",
        ingredients: ["spaghetti", "eggs", "bacon", "parmesan"],
        instructions: "1. Cook pasta\n2. Fry bacon\n3. Mix eggs with cheese\n4. Combine all ingredients",
        cookTime: "25 mins",
        image: "https://images.unsplash.com/photo-1588013273468-315fd88ea34c?ixlib=rb-1.2.1&auto=format&fit=crop&w=600"
    },
    {
        name: "Vegetable Soup",
        ingredients: ["carrots", "celery", "onion", "vegetable broth"],
        instructions: "1. Chop vegetables\n2. Sauté in pot\n3. Add broth\n4. Simmer for 30 mins",
        cookTime: "40 mins",
        image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?ixlib=rb-1.2.1&auto=format&fit=crop&w=600"
    }
];

// Helper function to make API calls
async function fetchRecipeData(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

// Recipe search functionality
async function findRecipes() {
    const ingredientInputValue = document.getElementById('ingredientInput').value.trim().toLowerCase();
    if (!ingredientInputValue) {
        alert('Please enter ingredients (separated by commas)');
        return;
    }

    // Show loading state
    recipesList.innerHTML = '<p class="loading">Searching for recipes...</p>';

    try {
        // Clean and split ingredients
        const searchIngredients = ingredientInputValue
            .split(',')
            .map(ing => ing.trim().toLowerCase())
            .filter(ing => ing.length > 0);

        if (searchIngredients.length === 0) {
            alert('Please enter valid ingredients');
            return;
        }

        // Get recipes for the first ingredient
        const firstIngredientResponse = await fetchRecipeData(
            `${config.API_ENDPOINT}${config.SEARCH_BY_INGREDIENT}${encodeURIComponent(searchIngredients[0])}`
        );

        if (!firstIngredientResponse.meals) {
            showNoRecipesFound(searchIngredients.join(', '));
            return;
        }

        // Get full details for each recipe
        const recipeDetails = await Promise.all(
            firstIngredientResponse.meals.map(meal =>
                fetchRecipeData(`${config.API_ENDPOINT}${config.GET_RECIPE_DETAILS}${meal.idMeal}`)
            )
        );

        // Filter recipes that contain ALL searched ingredients
        const matchingRecipes = recipeDetails
            .filter(detail => detail.meals && detail.meals[0])
            .map(detail => {
                const recipe = detail.meals[0];
                const recipeIngredients = [];
                
                // Get all ingredients from the recipe
                for (let i = 1; i <= 20; i++) {
                    const ingredient = recipe[`strIngredient${i}`];
                    if (ingredient && ingredient.trim() !== '') {
                        recipeIngredients.push(ingredient.toLowerCase());
                    }
                }

                // Check if recipe contains ALL search ingredients
                const matchedIngredients = searchIngredients.filter(searchIng =>
                    recipeIngredients.some(recipeIng =>
                        recipeIng.includes(searchIng) ||
                        searchIng.includes(recipeIng)
                    )
                );

                // Only include recipes that contain ALL searched ingredients
                if (matchedIngredients.length === searchIngredients.length) {
                    return {
                        recipe,
                        matchCount: matchedIngredients.length,
                        totalIngredients: searchIngredients.length,
                        matchedIngredients
                    };
                }
                return null;
            })
            .filter(item => item !== null);

        if (matchingRecipes.length > 0) {
            // Display results
            recipesList.innerHTML = '<div class="recipes-grid"></div>';
            const recipesGrid = recipesList.querySelector('.recipes-grid');

            // Show match summary
            const matchSummary = document.createElement('div');
            matchSummary.className = 'match-summary';
            matchSummary.innerHTML = `
                <p>Found ${matchingRecipes.length} recipes that use ALL your ingredients:</p>
                <p class="ingredient-list">${searchIngredients.join(', ')}</p>
            `;
            recipesGrid.insertAdjacentElement('beforebegin', matchSummary);

            // Display recipes
            matchingRecipes.forEach(item => {
                displayRecipe(
                    item.recipe,
                    recipesGrid,
                    searchIngredients,
                    item.matchCount,
                    item.totalIngredients,
                    item.matchedIngredients
                );
            });
        } else {
            showNoRecipesFound(searchIngredients.join(', '));
        }
    } catch (error) {
        console.error('Search failed:', error);
        recipesList.innerHTML = `
            <div class="error-container">
                <p class="error">Sorry, we couldn't find recipes right now. Please try:</p>
                <ul class="error-suggestions">
                    <li>Check your internet connection</li>
                    <li>Try with fewer ingredients</li>
                    <li>Try these popular combinations:</li>
                </ul>
                <div class="suggestion-buttons">
                    <button onclick="tryIngredient('chicken')">Chicken</button>
                    <button onclick="tryIngredient('beef')">Beef</button>
                    <button onclick="tryIngredient('fish')">Fish</button>
                </div>
            </div>
        `;
    }
}

// Helper function to show no recipes found message
function showNoRecipesFound(ingredients) {
    const searchIngredients = ingredients.split(',').map(ing => ing.trim());
    const recipeVariations = generateRecipeVariations(searchIngredients);
    
    recipesList.innerHTML = `
        <div class="ai-recipe-container">
            <div class="ai-recipe-header">
                <h3>Recipe Variations with Your Ingredients</h3>
                <p>Here are different AI🤖 ways to cook with your ingredients!</p>
            </div>
            <div class="recipes-grid">
                ${recipeVariations.map(recipe => `
                    <div class="recipe-card ai-generated">
                        <div class="recipe-content">
                            <h3>${recipe.strMeal}</h3>
                            <div class="recipe-style ${recipe.style.toLowerCase()}">
                                ${recipe.style}
                                <span class="style-description">${recipe.description}</span>
                            </div>
                            <div class="cooking-time">
                                <i class="fas fa-clock"></i>
                                Estimated Cooking Time: ${recipe.cookingTime} minutes
                            </div>
                            <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" class="recipe-image">
                            <div class="recipe-details">
                                <div class="ingredients-section">
                                    <h4>Ingredients:</h4>
                                    <ul>
                                        ${recipe.ingredients.map(ing => `
                                            <li class="matched-ingredient">${ing.measure} ${ing.ingredient}</li>
                                        `).join('')}
                                    </ul>
                                </div>
                                <div class="instructions-section">
                                    <h4>Instructions:</h4>
                                    <ol>
                                        ${recipe.strInstructions.split('\n').map(step => `
                                            <li>${step}</li>
                                        `).join('')}
                                    </ol>
                                </div>
                                <div class="timer-section">
                                    <button onclick="startTimerForRecipe(${recipe.cookingTime})" class="timer-button">
                                        Start ${recipe.cookingTime}m Timer
                                    </button>
                                    <div class="timer-display" style="display: none;">
                                        <span class="minutes">00</span>:<span class="seconds">00</span>
                                        <div class="timer-controls">
                                            <button onclick="pauseTimer(this)" class="pause-button">Pause</button>
                                            <button onclick="resetTimer(this)" class="reset-button">Reset</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Helper function to try suggested ingredients
function tryIngredient(ingredient) {
    ingredientInput.value = ingredient;
    findRecipes();
}

// Display recipe in a card format
function displayRecipe(recipe, container, searchIngredients, matchCount, totalIngredients, matchedIngredients) {
    const recipeCard = document.createElement('div');
    recipeCard.className = 'recipe-card';
    
    // Calculate estimated cooking time based on ingredients and instructions
    const cookingTime = calculateCookingTime(recipe);
    
    // Get ingredients and measurements
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        const measure = recipe[`strMeasure${i}`];
        if (ingredient && ingredient.trim() !== '') {
            // Highlight matched ingredients
            const ingredientText = `${measure} ${ingredient}`;
            const isMatched = searchIngredients.some(searchIng => 
                ingredient.toLowerCase().includes(searchIng) || 
                searchIng.includes(ingredient.toLowerCase())
            );
            ingredients.push({
                text: ingredientText,
                isMatched: isMatched
            });
        }
    }

    // Split instructions into steps
    const instructionSteps = recipe.strInstructions
        .split(/\d+\.|\r\n|\n|\r/)
        .map(step => step.trim())
        .filter(step => step.length > 0);

    recipeCard.innerHTML = `
        <div class="recipe-image">
            <img src="${recipe.image}" alt="${recipe.name}">
            <div class="recipe-header">
                <h3>${recipe.name}</h3>
                <div class="cook-time-badge">
                    <i class="fas fa-clock"></i>
                    <span>${recipe.cookTime}</span>
                </div>
            </div>
        </div>
        <div class="recipe-content">
            <div class="recipe-details">
                <div class="match-count">
                    <span>Contains ${matchCount} of ${totalIngredients} ingredients</span>
                    <div class="matched-ingredients">
                        Matched: ${matchedIngredients.join(', ')}
                    </div>
                </div>
                <div class="cooking-time">
                    <i class="fas fa-clock"></i>
                    Estimated Cooking Time: ${cookingTime} minutes
                </div>
                <div class="ingredients-section">
                    <h4>Ingredients:</h4>
                    <ul>
                        ${ingredients.map(ing => `
                            <li class="${ing.isMatched ? 'matched-ingredient' : ''}">${ing.text}</li>
                        `).join('')}
                    </ul>
                </div>
                <div class="instructions-section">
                    <h4>Instructions:</h4>
                    <ol>
                        ${instructionSteps.map(step => `
                            <li>${step}</li>
                        `).join('')}
                    </ol>
                </div>
                <div class="timer-section">
                    <button onclick="startTimerForRecipe(${cookingTime})" class="timer-button">
                        Start ${cookingTime}m Timer
                    </button>
                    <div class="timer-display" style="display: none;">
                        <span class="minutes">00</span>:<span class="seconds">00</span>
                        <div class="timer-controls">
                            <button onclick="pauseTimer(this)" class="pause-button">Pause</button>
                            <button onclick="resetTimer(this)" class="reset-button">Reset</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    container.appendChild(recipeCard);
}

// Helper function to get recipe image based on ingredients
function getRecipeImage(ingredients, recipeName) {
    // Map of ingredients to their image URLs
    const imageMap = {
        'chicken': 'https://www.themealdb.com/images/ingredients/chicken.png',
        'rice': 'https://www.themealdb.com/images/ingredients/rice.png',
        'egg': 'https://www.themealdb.com/images/ingredients/egg.png',
        'potato': 'https://www.themealdb.com/images/ingredients/potato.png',
        'onion': 'https://www.themealdb.com/images/ingredients/onion.png'
    };

    // Default images for different recipe types
    const defaultImages = {
        'chicken': 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
        'rice': 'https://www.themealdb.com/images/media/meals/wruvqv1511880994.jpg',
        'egg': 'https://www.themealdb.com/images/media/meals/wwuqvt1487345467.jpg',
        'potato': 'https://www.themealdb.com/images/media/meals/tvtxpq1511464705.jpg'
    };

    // Find the main ingredient
    const mainIngredient = ingredients.find(ing => 
        ['chicken', 'rice', 'egg', 'potato'].includes(ing.toLowerCase())
    );

    // Return appropriate image URL
    return defaultImages[mainIngredient.toLowerCase()] || 'https://www.themealdb.com/images/media/meals/wuxrtu1483564296.jpg';
}

// Helper function to generate multiple recipe variations
function generateRecipeVariations(ingredients) {
    const variations = [];
    const mainIngredients = ingredients.map(ing => ing.toLowerCase());
    
    // Base recipe styles
    const styles = [
        { name: 'Classic', description: 'Traditional home-style cooking' },
        { name: 'Spicy', description: 'With added heat and spices' },
        { name: 'Healthy', description: 'Low-calorie and nutritious' },
        { name: 'Quick', description: 'Ready in 30 minutes or less' }
    ];

    styles.forEach(style => {
        const recipe = generateRecipeVariation(mainIngredients, style);
        variations.push(recipe);
    });

    return variations;
}

function generateRecipeVariation(ingredients, style) {
    const proteins = ['chicken', 'egg', 'beef', 'fish'];
    const starches = ['rice', 'potato', 'pasta', 'bread'];
    const vegetables = ['onion', 'garlic', 'tomato', 'carrot'];
    
    const mainProtein = ingredients.find(ing => proteins.includes(ing)) || '';
    const mainStarch = ingredients.find(ing => starches.includes(ing)) || '';
    const mainVegetables = ingredients.filter(ing => vegetables.includes(ing));
    
    // Generate recipe name with style
    let recipeName = '';
    if (mainProtein && mainStarch) {
        recipeName = `${style.name} ${mainProtein.charAt(0).toUpperCase() + mainProtein.slice(1)} ${mainStarch.charAt(0).toUpperCase() + mainStarch.slice(1)}`;
    } else if (mainProtein) {
        recipeName = `${style.name} ${mainProtein.charAt(0).toUpperCase() + mainProtein.slice(1)} Delight`;
    } else {
        recipeName = `${style.name} ${ingredients[0].charAt(0).toUpperCase() + ingredients[0].slice(1)} Special`;
    }
    
    let instructions = [];
    let cookingTime = style.name === 'Quick' ? 20 : 30; // Base cooking time
    
    // Style-specific preparations
    switch(style.name) {
        case 'Spicy':
            instructions.push('Prepare spice mixture with red chili, black pepper, and your favorite hot spices.');
            break;
        case 'Healthy':
            instructions.push('Use minimal oil and prepare all ingredients with health in mind.');
            break;
        case 'Quick':
            instructions.push('Prepare all ingredients before starting to cook for faster cooking.');
            break;
        default:
            instructions.push('Gather all ingredients and prepare your cooking area.');
    }
    
    // Common preparation steps
    if (ingredients.includes('onion')) {
        instructions.push('Finely chop the onions.');
    }
    if (ingredients.includes('potato')) {
        instructions.push('Peel and cube the potatoes into medium-sized pieces.');
        cookingTime += style.name === 'Quick' ? 10 : 15;
    }
    
    // Style-specific cooking steps
    if (ingredients.includes('rice')) {
        if (style.name === 'Healthy') {
            instructions.push('Wash the brown rice thoroughly and cook it with 2.5 cups of water until fluffy.');
        } else {
            instructions.push('Wash the rice thoroughly and cook it with 2 cups of water until fluffy.');
        }
        cookingTime += style.name === 'Quick' ? 15 : 20;
    }
    
    if (ingredients.includes('chicken')) {
        if (style.name === 'Spicy') {
            instructions.push('Marinate chicken with spice mixture.');
            instructions.push('Cook the chicken until well-seasoned and spicy.');
        } else if (style.name === 'Healthy') {
            instructions.push('Grill or bake the chicken pieces with minimal oil.');
        } else if (style.name === 'Quick') {
            instructions.push('Cut chicken into smaller pieces for faster cooking.');
            instructions.push('Cook chicken on high heat until done.');
        } else {
            instructions.push('Cook chicken until golden brown.');
        }
        cookingTime += style.name === 'Quick' ? 15 : 20;
    }
    
    if (ingredients.includes('egg')) {
        instructions.push('Beat the eggs in a bowl.');
        if (style.name === 'Spicy') {
            instructions.push('Add chopped green chilies to eggs.');
        }
        cookingTime += 5;
    }
    
    // Combining steps based on style
    if (ingredients.includes('onion')) {
        if (style.name === 'Healthy') {
            instructions.push('Sauté onions with minimal oil until translucent.');
        } else {
            instructions.push('Sauté onions until golden brown.');
        }
    }
    
    // Final steps based on style
    switch(style.name) {
        case 'Spicy':
            instructions.push('Add extra hot sauce or chili flakes to taste.');
            break;
        case 'Healthy':
            instructions.push('Garnish with fresh herbs and serve with a side salad.');
            break;
        case 'Quick':
            instructions.push('Quick final seasoning and serve immediately.');
            break;
        default:
            instructions.push('Season with salt and pepper to taste.');
    }
    
    instructions.push('Serve and enjoy!');
    
    return {
        strMeal: recipeName,
        strInstructions: instructions.join('\n'),
        strMealThumb: getRecipeImage(ingredients, recipeName),
        style: style.name,
        description: style.description,
        cookingTime: cookingTime,
        ingredients: ingredients.map(ing => ({
            ingredient: ing,
            measure: estimateMeasure(ing)
        }))
    };
}

// Helper function to estimate measurements
function estimateMeasure(ingredient) {
    const measures = {
        'chicken': '500g',
        'egg': '2-3 pieces',
        'rice': '2 cups',
        'potato': '2-3 medium',
        'onion': '1 large',
        'garlic': '2-3 cloves',
        'tomato': '2 medium',
        'carrot': '2 medium'
    };
    return measures[ingredient.toLowerCase()] || '1 portion';
}

// Calculate estimated cooking time based on recipe complexity
function calculateCookingTime(recipe) {
    let baseTime = 20; // Base cooking time in minutes
    
    // Count number of ingredients
    let ingredientCount = 0;
    for (let i = 1; i <= 20; i++) {
        if (recipe[`strIngredient${i}`] && recipe[`strIngredient${i}`].trim() !== '') {
            ingredientCount++;
        }
    }
    
    // Add time based on number of ingredients
    baseTime += ingredientCount * 5;
    
    // Add time based on instruction complexity
    const instructions = recipe.strInstructions.toLowerCase();
    
    // Check for time-consuming cooking methods
    if (instructions.includes('simmer') || instructions.includes('slow cook')) {
        baseTime += 30;
    }
    if (instructions.includes('bake') || instructions.includes('roast')) {
        baseTime += 45;
    }
    if (instructions.includes('marinade') || instructions.includes('marinate')) {
        baseTime += 60;
    }
    
    // Round to nearest 5 minutes
    return Math.round(baseTime / 5) * 5;
}

// Timer functionality
function startTimerForRecipe(minutes) {
    const timerSection = event.target.closest('.timer-section');
    const timerButton = timerSection.querySelector('.timer-button');
    const timerDisplay = timerSection.querySelector('.timer-display');
    
    timerButton.style.display = 'none';
    timerDisplay.style.display = 'block';
    
    let totalSeconds = minutes * 60;
    const minutesSpan = timerDisplay.querySelector('.minutes');
    const secondsSpan = timerDisplay.querySelector('.seconds');
    
    function updateDisplay() {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        minutesSpan.textContent = minutes.toString().padStart(2, '0');
        secondsSpan.textContent = seconds.toString().padStart(2, '0');
    }
    
    updateDisplay();
    
    const timerId = setInterval(() => {
        if (totalSeconds > 0) {
            totalSeconds--;
            updateDisplay();
        } else {
            clearInterval(timerId);
            alert('Cooking timer finished!');
            timerButton.style.display = 'block';
            timerDisplay.style.display = 'none';
        }
    }, 1000);
    
    timerDisplay.dataset.timerId = timerId;
    timerDisplay.dataset.totalSeconds = totalSeconds;
}

function pauseTimer(button) {
    const timerDisplay = button.closest('.timer-display');
    const timerId = timerDisplay.dataset.timerId;
    
    if (timerId) {
        clearInterval(timerId);
        timerDisplay.dataset.timerId = '';
        button.textContent = 'Resume';
        button.onclick = function() { resumeTimer(this); };
    }
}

function resumeTimer(button) {
    const timerDisplay = button.closest('.timer-display');
    const totalSeconds = parseInt(timerDisplay.dataset.totalSeconds);
    
    button.textContent = 'Pause';
    button.onclick = function() { pauseTimer(this); };
    
    startTimerForRecipe(Math.ceil(totalSeconds / 60));
}

function resetTimer(button) {
    const timerSection = button.closest('.timer-section');
    const timerButton = timerSection.querySelector('.timer-button');
    const timerDisplay = timerSection.querySelector('.timer-display');
    const timerId = timerDisplay.dataset.timerId;
    
    if (timerId) {
        clearInterval(timerId);
    }
    
    timerButton.style.display = 'block';
    timerDisplay.style.display = 'none';
}

// Modify the display function to handle sample recipes
function displayRecipes(recipes) {
    const recipesList = document.getElementById('recipesList');
    recipesList.innerHTML = '<div class="recipes-grid"></div>';
    const recipesGrid = recipesList.querySelector('.recipes-grid');

    recipes.forEach(recipe => {
        const recipeCard = document.createElement('div');
        recipeCard.className = 'recipe-card';
        recipeCard.innerHTML = `
            <div class="recipe-image">
                <img src="${recipe.image}" alt="${recipe.name}">
                <div class="recipe-header">
                    <h3>${recipe.name}</h3>
                    <div class="cook-time-badge">
                        <i class="fas fa-clock"></i>
                        <span>${recipe.cookTime}</span>
                    </div>
                </div>
            </div>
            <div class="recipe-content">
                <div class="recipe-details">
                    <div class="ingredients-section">
                        <h4><i class="fas fa-carrot"></i> Ingredients</h4>
                        <ul class="ingredients-list">
                            ${recipe.ingredients.map(ing => `
                                <li>${ing}</li>
                            `).join('')}
                        </ul>
                    </div>
                    <div class="instructions-section">
                        <h4><i class="fas fa-list-ol"></i> Instructions</h4>
                        <ol class="instructions-list">
                            ${recipe.instructions.split('\n').map(step => `
                                <li>${step}</li>
                            `).join('')}
                        </ol>
                    </div>
                </div>
            </div>
        `;
        recipesGrid.appendChild(recipeCard);
    });
}

// Add event listener to show sample recipes on page load
document.addEventListener('DOMContentLoaded', () => {
    displayRecipes(sampleRecipes);
});

// Event listeners
findRecipesBtn.addEventListener('click', findRecipes);
startTimerBtn.addEventListener('click', startTimer);
pauseTimerBtn.addEventListener('click', pauseTimer);
resetTimerBtn.addEventListener('click', resetTimer);

// Allow Enter key to trigger recipe search
ingredientInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        findRecipes();
    }
});
