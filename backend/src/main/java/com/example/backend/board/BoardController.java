package com.example.backend.board;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.board.dto.BoardDto;

/** ボード全体を返すAPI */
@RestController
public class BoardController {

	private final BoardService service;

	public BoardController(BoardService service) {
		this.service = service;
	}

	@GetMapping("/api/board")
	public BoardDto board() {
		return service.getBoard();
	}

}
