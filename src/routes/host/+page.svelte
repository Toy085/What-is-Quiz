<script lang="ts">
    import { io } from "socket.io-client";
    import { onMount, onDestroy } from "svelte";
    import { PUBLIC_BACKEND_URL } from '$env/static/public';

    const ENDPOINT = PUBLIC_BACKEND_URL;
    const socket = io(ENDPOINT);

    let Teams: number = $state(3)
    let MaxPlayers: number = $state(6)
    let password: string = $state("")
    let Quiz: string = $state("")

    onMount(() => {
        Quiz = localStorage?.getItem('localQuiz') ?? "";
    });

    function host(event: Event) {
        event.preventDefault()
        if (!Quiz) {
            const a = document.createElement("a");
            a.href = "/";
            socket.disconnect();
            a.click();
            return;
        }
        socket.emit("host", (Quiz), (Teams), (MaxPlayers), (password), (response) => {
            if (response.status === 200) {
                document.cookie = "token=" + response.token;
                localStorage?.setItem("playerState", "host");
                localStorage?.setItem("gameID", response.gameID);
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

<h1 class="text-6xl font-bold m-5 text-center">Host</h1>

<form onsubmit={host} class="flex flex-col bg-blue-700/10 w-75 m-auto mt-5 p-5 gap-2 rounded-2xl">
    <label for="teams">Teams:</label>
    <input type="number" id="teams" name="teams" bind:value={Teams} placeholder="3" min="2" max="5" class="bg-amber-50/25" required>
    <label for="mxU">Max Players:</label>
    <input type="number" id="mxU" name="mxU" bind:value={MaxPlayers} placeholder="6" min="2" max="12" class="bg-amber-50/25" required>
    <label for="pwd">Password (not required):</label>
    <input type="password" id="pwd" name="pwd" bind:value={password} class="bg-amber-50/25">

    <button class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded cursor-pointer">Host</button>
</form>