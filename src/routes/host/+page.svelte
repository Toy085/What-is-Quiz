<script lang="ts">
    import { io } from "socket.io-client";

    const ENDPOINT = 'http://localhost:3000';
    const socket = io(ENDPOINT);

    //socket.emit("host")
</script>

<h1 class="text-6xl font-bold m-5 text-center">Host</h1>

<form>
    <!--Add form-->
    <!--Password, max users, etc-->
</form>