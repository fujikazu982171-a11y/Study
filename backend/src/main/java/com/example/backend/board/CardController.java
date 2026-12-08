package com.example.backend.board;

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

import com.example.backend.board.dto.CardDto;
import com.example.backend.board.dto.CompleteCardResponse;
import com.example.backend.board.dto.CreateCardRequest;
import com.example.backend.board.dto.MoveCardRequest;
import com.example.backend.board.dto.SortCardsRequest;
import com.example.backend.board.dto.UpdateCardRequest;
import com.example.backend.board.dto.UpdateDescriptionRequest;
import com.example.backend.board.dto.UpdateDueDateRequest;

import jakarta.validation.Valid;

/** カードの読み取り、登録、更新、移動、並べ替え、完了、削除と、ラベルの付け外しのAPI */
@RestController
public class CardController {

	private final CardService service;

	public CardController(CardService service) {
		this.service = service;
	}

	@GetMapping("/api/cards/{id}")
	public CardDto card(@PathVariable Long id) {
		return service.getCard(id);
	}

	@PostMapping("/api/lists/{listId}/cards")
	@ResponseStatus(HttpStatus.CREATED)
	public CardDto createCard(@PathVariable Long listId, @Valid @RequestBody CreateCardRequest request) {
		return service.createCard(listId, request);
	}

	@PatchMapping("/api/cards/{id}")
	public CardDto updateCard(@PathVariable Long id, @Valid @RequestBody UpdateCardRequest request) {
		return service.updateCard(id, request);
	}

	@PutMapping("/api/cards/{id}/due-date")
	public CardDto updateDueDate(@PathVariable Long id, @RequestBody UpdateDueDateRequest request) {
		return service.updateDueDate(id, request);
	}

	@PutMapping("/api/cards/{id}/description")
	public CardDto updateDescription(@PathVariable Long id, @Valid @RequestBody UpdateDescriptionRequest request) {
		return service.updateDescription(id, request);
	}

	@PutMapping("/api/cards/{id}/position")
	public CardDto moveCard(@PathVariable Long id, @Valid @RequestBody MoveCardRequest request) {
		return service.moveCard(id, request);
	}

	@PutMapping("/api/lists/{listId}/card-order")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void sortCards(@PathVariable Long listId, @Valid @RequestBody SortCardsRequest request) {
		service.sortCards(listId, request);
	}

	@PostMapping("/api/cards/{id}/complete")
	public CompleteCardResponse completeCard(@PathVariable Long id) {
		return service.completeCard(id);
	}

	@DeleteMapping("/api/cards/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteCard(@PathVariable Long id) {
		service.deleteCard(id);
	}

	@PutMapping("/api/cards/{id}/labels/{labelId}")
	public CardDto addLabel(@PathVariable Long id, @PathVariable Long labelId) {
		return service.addLabel(id, labelId);
	}

	@DeleteMapping("/api/cards/{id}/labels/{labelId}")
	public CardDto removeLabel(@PathVariable Long id, @PathVariable Long labelId) {
		return service.removeLabel(id, labelId);
	}

}
