<script lang="ts">
  import closeIcon from "$lib/assets/icons/close_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.svg";

  interface Props {
    creation: boolean;
    hosting: boolean;
    QuestionText: Array<string>;
    CategoriesText: Array<string>;
    disabledCells?: Array<number>;
    openCell?: (index: number, cellType: number) => void;
    lockCell?: (cellID: number) => void;
  }

  let {
    creation = false,
    hosting = false,
    QuestionText = $bindable(Array(25).fill("")),
    CategoriesText = $bindable(Array(5).fill("Lorem")),
    disabledCells = $bindable([]),
    openCell: onOpenCell,
    lockCell: onLockCell
  }: Props = $props();

  const cellTypes = {
    text: 0,
    title: 1
  };

  let activeCell = $state<number | null>(null);
  let currentCellType = $state<number>(cellTypes.text);

  const cells = Array.from({ length: 25 }, (_, i) => i);
  const titleCells = Array.from({ length: 5 }, (_, i) => i);

  function editCell(index: number, cellType: number): void {
    if (cellType === cellTypes.text && disabledCells.includes(index)) {
      return;
    }

    currentCellType = cellType;
    activeCell = activeCell === index && currentCellType === cellType
      ? null
      : index;
  }

  function onCellClick(index: number, cellType: number) {
    if (creation) {
      editCell(index, cellType);
      return;
    }

    if (disabledCells.includes(index)) return;

    onOpenCell?.(index, cellType);
  }

  function openCell(index: number, cellType: number): void {
    if (cellType === cellTypes.text && (index < 0 || index >= 25)) return;
    if (cellType === cellTypes.title && (index < 0 || index >= 5)) return;

    if (cellType === cellTypes.text && disabledCells.includes(index)) return;

    currentCellType = cellType;
    activeCell = index;
  }

  function disableCell(cellID: number): void {
    if (cellID < 0 || cellID >= 25) return;

    if (!disabledCells.includes(cellID)) {
      disabledCells = [...disabledCells, cellID];
    }

    if (activeCell === cellID && currentCellType === cellTypes.text) {
      closeEditCell();
    }
  }

  function lockCell(cellID: number): void {
    if (cellID < 0 || cellID >= 25) return;

    disableCell(cellID);
    onLockCell?.(cellID);
  }

  function enableCell(cellID: number): void {
    if (cellID < 0 || cellID >= 25) return;

    disabledCells = disabledCells.filter((index) => index !== cellID);
  }

  function closeEditCell(): void {
    activeCell = null;
  }

  function requestCloseCell(): void {
    if (activeCell === null) return;

    const index = activeCell;
    onLockCell?.(index);
    closeEditCell();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      closeEditCell();
    }
  }

  export { openCell, disableCell, lockCell, enableCell };
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex flex-col items-center relative gap-1.5 m-5">

  <!-- Title Cells -->
  <div class="grid gap-2.5 justify-center grid-cols-[repeat(5,200px)]">
    {#each titleCells as index}
      <button
        type="button"
        class="flex justify-center items-center rounded-sm w-50 min-h-13 max-h-25 bg-blue-700 transition-all ease-in-out delay-50"
        class:hover:bg-blue-900={creation}
        class:cursor-pointer={creation}
        onclick={() => onCellClick(index, cellTypes.title)}
      >
        <h2 class="text-xl font-bold text-white m-1.5">
          {CategoriesText[index] ?? CategoriesText[0]}
        </h2>
      </button>
    {/each}
  </div>

  <!-- Question Cells -->
  <div
    class="grid gap-2.5 justify-center grid-cols-[repeat(5,200px)]"
    id="gameBoard"
  >
    {#each cells as index}
      <button
        type="button"
        class="flex justify-center items-center rounded-lg w-50 h-25 transition-all ease-in-out delay-50"
        class:bg-blue-600={!disabledCells.includes(index)}
        class:hover:bg-blue-700={!disabledCells.includes(index)}
        class:bg-gray-500={disabledCells.includes(index)}
        class:cursor-not-allowed={disabledCells.includes(index)}
        class:cursor-pointer={!disabledCells.includes(index)}
        disabled={disabledCells.includes(index)}
        aria-disabled={disabledCells.includes(index)}
        id={"cell" + index}
        data-index={index}
        onclick={() => onCellClick(index, cellTypes.text)}
      >
        <p class="text-xl font-normal text-white">
          ${(Math.floor(index / 5) + 1) * 100}
        </p>
      </button>
    {/each}
  </div>
</div>

<!-- Expanded Question Cell -->
{#if activeCell !== null && currentCellType === cellTypes.text}
  <div
    class="flex justify-center items-center rounded-lg w-[70vw] h-[35vw] shadow-2xl absolute top-[40%] left-[50%] -translate-x-1/2 -translate-y-1/2 bg-blue-600 p-5 z-10"
  >
    {#if creation}
      <textarea
        maxlength="125"
        bind:value={QuestionText[activeCell]}
        class="w-full h-full font-bold text-7xl text-center resize-none bg-transparent"
      ></textarea>
    {:else}
      <p class="font-bold text-7xl text-center">
        {QuestionText[activeCell]}
      </p>
    {/if}

    {#if hosting || creation}
      <button
        type="button"
        class="absolute top-0 right-0"
        onclick={requestCloseCell}
        aria-label="Close question"
      >
        <img alt="close" src={closeIcon} class="w-12" />
      </button>
    {/if}
  </div>
{/if}

<!-- Expanded Title Cell -->
{#if activeCell !== null && currentCellType === cellTypes.title && creation}
  <div
    class="flex justify-center items-center rounded-lg w-[60vw] h-[20vw] shadow-2xl absolute top-[40%] left-[50%] -translate-x-1/2 -translate-y-1/2 bg-blue-800 p-5 z-10"
  >
    <textarea
      maxlength="40"
      bind:value={CategoriesText[activeCell]}
      class="w-full h-[20vh] font-bold text-7xl text-center resize-none bg-transparent"
    ></textarea>

    <button
      type="button"
      class="absolute top-0 right-0"
      onclick={closeEditCell}
      aria-label="Close category"
    >
      <img alt="close" src={closeIcon} class="w-12" />
    </button>
  </div>
{/if}

{#if activeCell !== null}
  <div class="fixed top-0 left-0 w-full h-full bg-black/75 backdrop-blur-lg z-5"></div>
{/if}