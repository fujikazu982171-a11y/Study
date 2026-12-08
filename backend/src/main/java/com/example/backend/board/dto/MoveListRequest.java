package com.example.backend.board.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** リストを並べ替えるときに受け取る形。position は左から何番目か（1から） */
public record MoveListRequest(@NotNull @Min(1) Integer position) {
}
