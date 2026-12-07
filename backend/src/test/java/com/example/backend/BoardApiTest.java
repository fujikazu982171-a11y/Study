package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;


@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class BoardApiTest {

	@Autowired
	private MockMvcTester mvc;

	@Autowired
	private JdbcTemplate jdbc;

	@BeforeEach
	void setUp() {
		jdbc.execute("TRUNCATE card_labels, cards, labels, lists RESTART IDENTITY CASCADE");
		// わざと position の逆順で登録し、並び順の確認に使う
		jdbc.execute("INSERT INTO lists (name, position) VALUES ('B', 2), ('A', 1), ('Empty', 3)");
		jdbc.execute("INSERT INTO labels (name, color) VALUES ('赤', 'red'), ('青', 'blue')");
		jdbc.execute("""
				INSERT INTO cards (list_id, title, description, due_date, position) VALUES
				(2, 'a2', NULL, NULL, 2),
				(2, 'a1', '説明', DATE '2026-01-31', 1),
				(1, 'b1', NULL, NULL, 1)""");
		jdbc.execute("INSERT INTO card_labels (card_id, label_id) VALUES (2, 1), (2, 2)");
	}

	@Test
	void boardReturnsListsAndCardsInPositionOrder() {
		var json = assertThat(mvc.get().uri("/api/board")).hasStatusOk().bodyJson();
		json.extractingPath("$.lists[*].name").isEqualTo(java.util.List.of("A", "B", "Empty"));
		json.extractingPath("$.lists[0].cards[*].title").isEqualTo(java.util.List.of("a1", "a2"));
		json.extractingPath("$.lists[0].cards[0].dueDate").isEqualTo("2026-01-31");
		json.extractingPath("$.lists[0].cards[0].description").isEqualTo("説明");
		json.extractingPath("$.lists[0].cards[0].labels[*].color").isEqualTo(java.util.List.of("red", "blue"));
		json.extractingPath("$.lists[0].cards[1].labels").isEqualTo(java.util.List.of());
		json.extractingPath("$.lists[2].cards").isEqualTo(java.util.List.of());
	}

	@Test
	void cardDetailIsReturned() {
		var json = assertThat(mvc.get().uri("/api/cards/2")).hasStatusOk().bodyJson();
		json.extractingPath("$.title").isEqualTo("a1");
		json.extractingPath("$.labels.length()").isEqualTo(2);
	}

	@Test
	void unknownCardReturns404() {
		assertThat(mvc.get().uri("/api/cards/9999")).hasStatus(404);
	}

	@Test
	void labelsAreReturned() {
		var json = assertThat(mvc.get().uri("/api/labels")).hasStatusOk().bodyJson();
		json.extractingPath("$[*].name").isEqualTo(java.util.List.of("赤", "青"));
	}

}
