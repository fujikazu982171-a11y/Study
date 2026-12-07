package com.example.backend.board;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.board.Dtos.BoardDto;
import com.example.backend.board.Dtos.CardDto;
import com.example.backend.board.Dtos.LabelDto;

/** 読み取りAPI */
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

	@GetMapping("/api/cards/{id}")
	public CardDto card(@PathVariable Long id) {
		return service.getCard(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@GetMapping("/api/labels")
	public List<LabelDto> labels() {
		return service.getLabels();
	}

}
