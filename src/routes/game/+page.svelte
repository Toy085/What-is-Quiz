<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import { io } from 'socket.io-client';
    import Gameboard from '$lib/gameboard.svelte';
    import dragIcon from "$lib/assets/icons/drag_indicator_24dp_000000_FILL0_wght400_GRAD0_opsz24.svg";
    import { PUBLIC_BACKEND_URL } from '$env/static/public';

    let inGame: boolean = $state(false);
    let host: boolean = $state(false);
    let lockedBuzzer: boolean = $state(true);
    let buzzed: number = $state(-1);

    const player = {
        username: "",
        id: 0,
    }

    let categoriesText = $state<string[]>(Array(5).fill("Lorem"));
    let questionText = $state<string[]>(Array(25).fill(""));
    let gameboard: any = $state();
    let disabledCells: Array<number> = $state([]);

    let username: string = $state("");
    let gameID: string = $state("");

    let teams: Array<Array<typeof player>> = $state([[]]); // Teams -> Players
    let maxTeams: number = $state(-1);

    const ENDPOINT = PUBLIC_BACKEND_URL;
    const socket = io(ENDPOINT);

    onMount(() => {
        host = localStorage?.getItem('playerState') == "host" ? true : false;
        gameID = localStorage?.getItem("gameID") ?? "";
        username = localStorage?.getItem("username") ?? "";
        if (localStorage?.getItem('localQuiz')) {
            const tempQuiz = JSON.parse(localStorage.getItem('localQuiz') || '{}');
            categoriesText = tempQuiz.categoriesText || Array(5).fill("Lorem");
            questionText = tempQuiz.questionText || Array(25).fill("");
        }

        if (gameID !== "") {
            const token = getCookie("token");
            socket.emit("rejoin", gameID, token, (response: any) => {
                if (response.status != 200) {
                    const a = document.createElement("a");
                    a.href = "/";
                    a.click();
                    return;
                }
                lockedBuzzer = response.lockBuzzer
                const tempQuiz = JSON.parse(response.quiz);
                categoriesText = tempQuiz.categoriesText || Array(5).fill("Lorem");
                questionText = tempQuiz.questionText || Array(25).fill("");
                localStorage.setItem("localQuiz", response.quiz);
                host = response.playerState == "host" ? true : false;
            });
        }

        socket.emit("getTeams", gameID, (response: any) => {
            if (response?.status != 200) { return; }
            teams = Array.isArray(response.teams) ? response.teams : [[]];
        });
        socket.emit("getGameStatus", gameID, (response: any) => {
            if (response.status != 200) { return; }
            
            inGame = response.inGame;
            maxTeams = response.maxTeams;
            disabledCells = response.disabledCells;
        });
    });

    onDestroy(() => {
        socket.disconnect();
    });

    function startGame() {
        const token = getCookie("token");
        socket.emit("startGame", gameID, token, (response: any) => {
            if (response?.status == 200) {
                inGame = true;
            }
        });
    }

    // Team functions
    function addTeam() {
        teams.push([]);
        const token = getCookie("token");
        socket.emit("setTeams", gameID, token, teams, (response: any) => {
            console.log(response);
        });
    }

    socket.on("updateTeams", () => {
        socket.emit("getTeams", gameID, (response: any) => {
            if (response?.status != 200) { return; }
            teams = Array.isArray(response.teams) ? response.teams : [[]];
        });
    });

    function dragstartHandler(ev: DragEvent) {
        const target = ev.currentTarget as HTMLElement;
        console.log(target)
        ev.dataTransfer?.setData("text/plain", target.lastChild?.textContent ?? "");
    }

    function dragoverHandler(ev: DragEvent) {
        ev.preventDefault();
    }

    function dropHandler(ev: DragEvent) {
        ev.preventDefault();
        const target = ev.currentTarget as HTMLElement;
        const destinationTeam = Number(target.dataset.teamIndex);
        const username = ev.dataTransfer?.getData("text/plain") ?? "";

        if (
            !Number.isInteger(destinationTeam) ||
            !username ||
            !teams[destinationTeam]
        ) {
            return;
        }
      
        const sourceTeamIndex = teams.findIndex(team =>
            team.some(player => player.username === username)
        );
      
        if (sourceTeamIndex === -1) return;
      
        const sourceTeam = teams[sourceTeamIndex];
        const playerIndex = sourceTeam.findIndex(
            player => player.username === username
        );
      
        if (playerIndex === -1) return;
      
        const [player] = sourceTeam.splice(playerIndex, 1);
        teams[destinationTeam].push(player);
      
        teams = [...teams];

        const token = getCookie("token");
        socket.emit("setTeams", gameID, token, teams, (response: any) => {
            console.log(response);
        });
    }

    socket.on("newPlayer", () => {
        socket.emit("getTeams", gameID, (response: any) => {
            if (response?.status != 200) { return; }
            teams = Array.isArray(response.teams) ? response.teams : [[]];
        });
    });

    socket.on("sGame", () => {
        inGame = true;
    });

    // Buzzer functions
    socket.on("lockBuzzer", (user: number, response: any) => {
        lockedBuzzer = true;
        buzzed = user;
    });

    socket.on("unlockBuzzer", () => {
        lockedBuzzer = false;
        buzzed = -1;
    });

    function buzz() {
        const token = getCookie("token");
        socket.emit("buzz", token, gameID);
    }

    function resetBuzzers() {
        const token = getCookie("token");
        socket.emit("resetBuzzers", gameID, token);
    }

    // Cell functions
    socket.on("oCell", (index: number, cellType: number) => {
        gameboard?.openCell(index, cellType);
    });
    
    socket.on("cCell", (index: number) => {
        gameboard?.disableCell(index);
        disabledCells.push(index);
    });

    function openCell(index: number, cellType: number) {
        const token = getCookie("token");
        socket.emit("openCell", gameID, token, index, cellType, (response: any) => {
            console.log(response);
        });
    }

    function closeCell(index: number) {
        const token = getCookie("token");
        socket.emit("closeCell", gameID, token, index, (response: any) => {
            console.log(response);
        });
    }

    function getCookie(cname: string) {
        let decodedCookie = decodeURIComponent(document.cookie);
        let ca = decodedCookie.split(';');
        let name = cname + "=";
        for(let i = 0; i <ca.length; i++) {
            let c = ca[i];
            while (c.charAt(0) == ' ') {
                c = c.substring(1);
            }
            if (c.indexOf(name) == 0) {
                return c.substring(name.length, c.length);
            }
        }
        return "";
    }
</script>

<h1 class="text-5xl font-bold m-5 text-center"><!--{host ? "Host" : "Play"}--></h1>

<h3 class="text-xl ml-10 -mt-5 font-medium text-gray-500">Game ID: {gameID}</h3>

{#if inGame}
    <Gameboard 
        bind:this={gameboard} 
        hosting={host} 
        creation={false}
        CategoriesText={categoriesText} 
        QuestionText={questionText}
        bind:disabledCells={disabledCells}
        openCell={openCell}
        lockCell={closeCell}
    />
    {#if !host}
        <button class="bg-red-500 hover:bg-red-700 text-white text-3xl font-bold py-2 px-4 block m-auto rounded cursor-pointer
        disabled:cursor-not-allowed disabled:bg-gray-500 mb-5 relative z-10" 
        onclick={buzz} disabled={lockedBuzzer}>Buzz</button> <!--SHOW WHEN CELL OPEN--> 
    {:else if host}
        <button class="bg-red-500 hover:bg-red-700 text-white text-3xl font-bold py-6 px-7 block m-auto rounded cursor-pointer
        disabled:cursor-not-allowed disabled:bg-gray-500 mb-5 relative z-10"
         onclick={resetBuzzers} disabled={!lockedBuzzer}>Unlock Buzzers</button>
    {/if}
    <div class="flex flex-row justify-evenly relative z-10">
        {#each teams as t, i}
            <div class="flex flex-col p-2 bg-gray-200/50 rounded shadow" id={"teamBox"+i}>
                <h4 class="font-bold">Team nr. {i + 1}</h4>
                {#each t as p}
                    <p class={p.id == buzzed ? "text-red-500" : ""}>{p.username}</p>
                {/each}
            </div>
        {/each}
    </div>
{:else}
    <div class="flex flex-col gap-2 justify-center items-center">
        <h1 class="text-5xl font-bold m-5 text-center">{host ? "Configure the teams" : "Waiting for host to start"}</h1>
        {#if host}
            <div class="flex flex-row gap-5 justify-evenly"> <!--ADD DRAG AND DROP-->
                {#each teams as t, i}
                    <div ondrop={dropHandler} ondragover={dragoverHandler} data-team-index={i} role="list" class="flex flex-col p-2 gap-2 bg-gray-200/50 rounded shadow" id={"teamBox"+i}>
                        <h4 class="font-bold text-2xl">Team nr. {i + 1}</h4>
                        {#each t as p}
                            <div draggable="true" ondragstart={dragstartHandler} class="flex flex-row cursor-grab bg-green-500/20 rounded p-1 w-fit hover:shadow" role="listitem" id={"Player" + p.username}>
                                <img src={dragIcon} alt="" class="-ml-2">
                                <p class="text-base">{p.username}</p>
                            </div>
                        {/each}
                    </div>
                {/each}
                {#if teams.length < maxTeams}
                    <button onclick={addTeam} class="flex flex-col p-2 rounded shadow bg-gray-200/20 hover:bg-gray-200/50 justify-evenly cursor-pointer">
                        <h4 class="font-bold">Add Team</h4>
                        <p class="text-5xl font-bold">+</p>
                    </button>
                {/if}
            </div>
            <button onclick={startGame} class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded cursor-pointer">Play</button>
        {:else}
            <div class="flex flex-row justify-evenly">
                {#each teams as t, i}
                    <div class="flex flex-col p-2 bg-gray-200/50 rounded shadow" id={"teamBox"+i}>
                        <h4 class="font-bold">Team nr. {i + 1}</h4>
                        {#each t as p}
                            <p>{p.username}</p>
                        {/each}
                    </div>
                {/each}
            </div>
        {/if}
    </div>
{/if}