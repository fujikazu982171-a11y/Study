package com.example.backend.board.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** カードを移動するときに受け取る形。position は移動先のリストで上から何番目か（1から） */
public record MoveCardRequest(@NotNull Long listId, @NotNull @Min(1) Integer position) {
}
