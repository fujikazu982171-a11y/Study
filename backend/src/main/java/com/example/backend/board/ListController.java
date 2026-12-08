package com.example.backend.board;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.board.dto.CreateListRequest;
import com.example.backend.board.dto.ListDto;
import com.example.backend.board.dto.ListNameDto;
import com.example.backend.board.dto.ListPositionDto;
import com.example.backend.board.dto.MoveListRequest;
import com.example.backend.board.dto.UpdateListRequest;

import jakarta.validation.Valid;

/** リストの登録、名前の変更、並べ替え、削除のAPI */
@RestController
@RequestMapping("/api/lists")
public class ListController {

	private final ListService service;

	public ListController(ListService service) {
		this.service = service;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public ListDto createList(@Valid @RequestBody CreateListRequest request) {
		return service.createList(request);
	}

	@PatchMapping("/{id}")
	public ListNameDto updateList(@PathVariable Long id, @Valid @RequestBody UpdateListRequest request) {
		return service.updateList(id, request);
	}

	@PutMapping("/{id}/position")
	public ListPositionDto moveList(@PathVariable Long id, @Valid @RequestBody MoveListRequest request) {
		return service.moveList(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteList(@PathVariable Long id) {
		service.deleteList(id);
	}

}
