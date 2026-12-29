<script lang="ts">
    import { onDestroy } from 'svelte';
    import { io } from "socket.io-client";
    import Returnbutton from "$lib/assets/returnbutton.svelte";
    import { PUBLIC_BACKEND_URL } from '$env/static/public';

    const ENDPOINT = PUBLIC_BACKEND_URL;
    const socket = io(ENDPOINT);

    let username: string = $state("");
    let password: string = $state("");
    let gameID: string = $state("");

    function join(event: Event) {
        event.preventDefault()
        if (username.length === 0) {return;}
        socket.emit("join", (gameID), (username), (password), (response) => {
            if (response.status === 200) {
                document.cookie = "token=" + response.token;
                localStorage?.setItem("playerState", "play");
                localStorage?.setItem("username", username);
                localStorage?.setItem("gameID", gameID);
                localStorage?.setItem("localQuiz", response.quiz);
                const a = document.createElement("a");
                a.href = "/game";
                socket.disconnect();
                a.click();
            } else {
                return response.status;
            }
        })
    }
    onDestroy(() => {
        socket.disconnect();
    });
</script>

<h1 class="text-4xl text-center font-bold m-5">Join a Game!</h1>

<form onsubmit={join} class="flex flex-col bg-blue-700/10 w-75 m-auto mt-5 p-5 gap-2 rounded-2xl">
    <label for="gId">Game ID:</label>
    <input type="text" id="gId" name="gId" bind:value={gameID} placeholder="ABC123" minlength="6" class="bg-amber-50/25" required>
    <label for="uName">Username:</label>
    <input type="text" id="uName" name="uName" bind:value={username} placeholder="John Doe" maxlength="32" class="bg-amber-50/25" required>
    <label for="pwd">Password (if required):</label>
    <input type="password" id="pwd" name="pwd" bind:value={password} class="bg-amber-50/25">

    <button class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded cursor-pointer">Join</button>
</form>

<Returnbutton />