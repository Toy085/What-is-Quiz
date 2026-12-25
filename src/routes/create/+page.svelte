<script lang="ts">
    import { onMount } from 'svelte';
    import Gameboard from '$lib/gameboard.svelte';
    import Returnbutton from '$lib/assets/returnbutton.svelte';

    let categoriesText = $state<string[]>(Array(5).fill("Lorem"));
    let questionText = $state<string[]>(Array(25).fill(""));
    let creationMode: boolean = $state(false);
    let autoSaveQuiz: boolean = $state(true);

    onMount(() => {
        if (localStorage?.getItem('localQuiz')) {
            const tempQuiz = JSON.parse(localStorage.getItem('localQuiz') || '{}');
            categoriesText = tempQuiz.categoriesText || Array(5).fill("Lorem");
            questionText = tempQuiz.questionText || Array(25).fill("");
        }
    });
    
    clearTimeout;
    setTimeout(autoSave, 10000);
    function autoSave() { 
        if (creationMode && autoSaveQuiz) {
            saveQuizTemp();
        } 
        setTimeout(autoSave, 10000);
    }

    function quizUpload(event: Event) {
        const input = event.target as HTMLInputElement;
        if (input.files && input.files.length > 0) {
            const file = input.files[0];
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const quizData = JSON.parse(e.target?.result as string);
                    categoriesText = quizData.categoriesText || Array(5).fill("Lorem");
                    questionText = quizData.questionText || Array(25).fill("");
                    creationMode = true;
                } catch (error) {
                    console.error("Error parsing JSON:", error);
                    return error;
                }
            };
            reader.readAsText(file);
            return;
        }
        console.error("No file selected");
    }

    function saveQuiz() {
        const quizData = { categoriesText, questionText };
        localStorage.setItem('localQuiz', JSON.stringify(quizData));
    }

    function saveQuizTemp() {
        const quizData = { categoriesText, questionText };
        localStorage.setItem('tempQuiz', JSON.stringify(quizData));
    }
    function quizRetrieval() {
        if (!window.confirm("Doing this will clear current quiz.")) {return;}
        const quizData = JSON.parse(localStorage.getItem('tempQuiz') || '{}');
        localStorage.setItem('localQuiz', JSON.stringify(quizData));
    }

    function exportQuiz() {
        const quizData = { categoriesText, questionText };
        let tempQuiz = JSON.stringify(quizData);
        const blob = new Blob([tempQuiz], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'quiz.WhatIsQuiz';
        a.click();
        URL.revokeObjectURL(url);
    }

    function clearQuiz() {
        if(!window.confirm("Doing this will permantly delete your quiz.")) {return;}
        categoriesText = Array(5).fill("Lorem");
        questionText = Array(25).fill("");
        const quizData = { categoriesText, questionText };
        localStorage.setItem('localQuiz', JSON.stringify(quizData));
    }
</script>

<h1 class="text-2xl font-bold m-4 text-center">Hello!</h1>

{#if creationMode}
    <Gameboard 
        hosting={false} 
        creation={true} 
        bind:QuestionText={questionText} 
        bind:CategoriesText={categoriesText} 
    />

    <div class="flex justify-center items-center m-auto w-[85vw]">
        <button onclick={saveQuiz} class="bg-blue-500 hover:bg-blue-700 m-auto inline text-white font-bold p-2 rounded cursor-pointer">Save Quiz</button>
        <button onclick={exportQuiz} class="bg-blue-500 hover:bg-blue-700 m-auto inline text-white font-bold p-2 rounded cursor-pointer">Export Quiz</button>
        <button onclick={quizRetrieval} class="bg-blue-500 hover:bg-blue-700 m-auto inline text-white font-bold p-2 rounded cursor-pointer">Recover Quiz</button>
        <button onclick={clearQuiz} class="bg-white hover:bg-gray-200 m-auto inline text-red-700 font-bold p-2 rounded cursor-pointer">Clear Quiz</button>
    </div>
{:else}
    <div class="flex flex-row m-5 justify-center items-center gap-5">
        <input type="file" id="jsonInput" accept=".WhatIsQuiz" onchange={quizUpload} class="hidden">
        <label for="jsonInput" class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded cursor-pointer">Edit an old Quiz</label>
        
        <button onclick={() => creationMode = true} class="bg-blue-500 hover:bg-blue-700 text-white font-bold p-2 rounded cursor-pointer">Create a new Quiz</button>
    </div>
{/if}

<Returnbutton />