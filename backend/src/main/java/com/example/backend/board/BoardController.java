package com.example.backend.board;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.example.backend.board.Dtos.BoardDto;
import com.example.backend.board.Dtos.CardDto;
import com.example.backend.board.Dtos.CreateCardRequest;
import com.example.backend.board.Dtos.CreateListRequest;
import com.example.backend.board.Dtos.LabelDto;
import com.example.backend.board.Dtos.ListDto;
import com.example.backend.board.Dtos.ListNameDto;
import com.example.backend.board.Dtos.ListPositionDto;
import com.example.backend.board.Dtos.MoveCardRequest;
import com.example.backend.board.Dtos.MoveListRequest;
import com.example.backend.board.Dtos.UpdateCardRequest;
import com.example.backend.board.Dtos.UpdateDescriptionRequest;
import com.example.backend.board.Dtos.UpdateDueDateRequest;
import com.example.backend.board.Dtos.UpdateListRequest;

import jakarta.validation.Valid;

/** ボードの読み取りと、リストとカードの登録、カードの更新と削除、リスト名の更新と並べ替えのAPI */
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

	@PostMapping("/api/lists/{listId}/cards")
	@ResponseStatus(HttpStatus.CREATED)
	public CardDto createCard(@PathVariable Long listId, @Valid @RequestBody CreateCardRequest request) {
		return service.createCard(listId, request)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PostMapping("/api/lists")
	@ResponseStatus(HttpStatus.CREATED)
	public ListDto createList(@Valid @RequestBody CreateListRequest request) {
		return service.createList(request);
	}

	@DeleteMapping("/api/cards/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteCard(@PathVariable Long id) {
		if (!service.deleteCard(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND);
		}
	}

	@PatchMapping("/api/lists/{id}")
	public ListNameDto updateList(@PathVariable Long id, @Valid @RequestBody UpdateListRequest request) {
		return service.updateList(id, request).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PutMapping("/api/lists/{id}/position")
	public ListPositionDto moveList(@PathVariable Long id, @Valid @RequestBody MoveListRequest request) {
		return service.moveList(id, request).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PatchMapping("/api/cards/{id}")
	public CardDto updateCard(@PathVariable Long id, @Valid @RequestBody UpdateCardRequest request) {
		return service.updateCard(id, request).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PutMapping("/api/cards/{id}/position")
	public CardDto moveCard(@PathVariable Long id, @Valid @RequestBody MoveCardRequest request) {
		return service.moveCard(id, request).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PutMapping("/api/cards/{id}/due-date")
	public CardDto updateDueDate(@PathVariable Long id, @RequestBody UpdateDueDateRequest request) {
		return service.updateDueDate(id, request).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PutMapping("/api/cards/{id}/description")
	public CardDto updateDescription(@PathVariable Long id, @Valid @RequestBody UpdateDescriptionRequest request) {
		return service.updateDescription(id, request)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@PutMapping("/api/cards/{id}/labels/{labelId}")
	public CardDto addLabel(@PathVariable Long id, @PathVariable Long labelId) {
		return service.addLabel(id, labelId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@DeleteMapping("/api/cards/{id}/labels/{labelId}")
	public CardDto removeLabel(@PathVariable Long id, @PathVariable Long labelId) {
		return service.removeLabel(id, labelId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@GetMapping("/api/labels")
	public List<LabelDto> labels() {
		return service.getLabels();
	}

}
