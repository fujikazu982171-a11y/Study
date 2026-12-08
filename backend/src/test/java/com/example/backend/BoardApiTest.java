package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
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
		jdbc.execute("TRUNCATE cards, labels, lists, completions RESTART IDENTITY CASCADE");
		// わざと position の逆順で登録し、並び順の確認に使う
		jdbc.execute("INSERT INTO lists (name, position) VALUES ('B', 2), ('A', 1), ('Empty', 3)");
		jdbc.execute("INSERT INTO labels (name, color) VALUES ('赤', 'red'), ('青', 'blue')");
		jdbc.execute("""
				INSERT INTO cards (list_id, title, description, due_date, position) VALUES
				(2, 'a2', NULL, NULL, 2),
				(2, 'a1', '説明', DATE '2026-01-31', 1),
				(1, 'b1', NULL, NULL, 1)""");
		jdbc.execute("UPDATE cards SET label_id = 1 WHERE id = 2");
	}

	@Test
	void boardReturnsListsAndCardsInPositionOrder() {
		var json = assertThat(mvc.get().uri("/api/board")).hasStatusOk().bodyJson();
		json.extractingPath("$.lists[*].name").isEqualTo(List.of("A", "B", "Empty"));
		json.extractingPath("$.lists[0].cards[*].title").isEqualTo(List.of("a1", "a2"));
		json.extractingPath("$.lists[0].cards[0].dueDate").isEqualTo("2026-01-31");
		json.extractingPath("$.lists[0].cards[0].description").isEqualTo("説明");
		json.extractingPath("$.lists[0].cards[0].label.color").isEqualTo("red");
		json.extractingPath("$.lists[0].cards[1].label").isNull();
		json.extractingPath("$.lists[2].cards").isEqualTo(List.of());
	}

	@Test
	void cardDetailIsReturned() {
		var json = assertThat(mvc.get().uri("/api/cards/2")).hasStatusOk().bodyJson();
		json.extractingPath("$.title").isEqualTo("a1");
		json.extractingPath("$.label.id").isEqualTo(1);
	}

	@Test
	void unknownCardReturns404() {
		assertThat(mvc.get().uri("/api/cards/9999")).hasStatus(404);
	}

	@Test
	void labelsAreReturned() {
		var json = assertThat(mvc.get().uri("/api/labels")).hasStatusOk().bodyJson();
		json.extractingPath("$[*].name").isEqualTo(List.of("赤", "青"));
	}

	@Test
	void createdCardIsAddedToEndOfList() {
		var json = assertThat(postCard(2, "{\"title\": \"new\"}")).hasStatus(201).bodyJson();
		json.extractingPath("$.title").isEqualTo("new");
		json.extractingPath("$.position").isEqualTo(3);
		assertThat(mvc.get().uri("/api/board")).bodyJson()
			.extractingPath("$.lists[0].cards[*].title")
			.isEqualTo(List.of("a1", "a2", "new"));
	}

	@Test
	void firstCardOfEmptyListGetsPosition1() {
		assertThat(postCard(3, "{\"title\": \"first\"}")).hasStatus(201).bodyJson()
			.extractingPath("$.position").isEqualTo(1);
	}

	@Test
	void titleIsStrippedBeforeSaving() {
		assertThat(postCard(3, "{\"title\": \"  　買い物　 \"}")).hasStatus(201).bodyJson()
			.extractingPath("$.title").isEqualTo("買い物");
	}

	@Test
	void titleOf100CharactersIsAccepted() {
		assertThat(postCard(3, "{\"title\": \"" + "a".repeat(100) + "\"}")).hasStatus(201);
	}

	@Test
	void invalidTitleReturns400AndIsNotSaved() {
		var bodies = List.of("{}", "{\"title\": \"\"}", "{\"title\": \"　　　\"}",
				"{\"title\": \"" + "a".repeat(101) + "\"}");
		for (String body : bodies) {
			assertThat(postCard(3, body)).hasStatus(400);
		}
		assertThat(countCards()).isEqualTo(3);
	}

	@Test
	void unknownListReturns404AndIsNotSaved() {
		assertThat(postCard(9999, "{\"title\": \"new\"}")).hasStatus(404);
		assertThat(countCards()).isEqualTo(3);
	}

	@Test
	void titleIsUpdatedAndOtherValuesAreKept() {
		assertThat(patchCard(2, "{\"title\": \"  　変更後　 \"}")).hasStatusOk().bodyJson()
			.extractingPath("$.title").isEqualTo("変更後");
		// 応答だけでなく、取り直しても保存されていることを確認する
		var json = assertThat(mvc.get().uri("/api/cards/2")).bodyJson();
		json.extractingPath("$.title").isEqualTo("変更後");
		json.extractingPath("$.listId").isEqualTo(2);
		json.extractingPath("$.position").isEqualTo(1);
		json.extractingPath("$.description").isEqualTo("説明");
		json.extractingPath("$.dueDate").isEqualTo("2026-01-31");
		json.extractingPath("$.label.id").isEqualTo(1);
	}

	@Test
	void invalidTitleOnUpdateReturns400AndIsNotChanged() {
		var bodies = List.of("{}", "{\"title\": \"\"}", "{\"title\": \"　　　\"}",
				"{\"title\": \"" + "a".repeat(101) + "\"}");
		for (String body : bodies) {
			assertThat(patchCard(2, body)).hasStatus(400);
		}
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson().extractingPath("$.title").isEqualTo("a1");
	}

	@Test
	void updatingUnknownCardReturns404() {
		assertThat(patchCard(9999, "{\"title\": \"new\"}")).hasStatus(404);
		assertThat(countCards()).isEqualTo(3);
	}

	@Test
	void dueDateIsSetAndOtherValuesAreKept() {
		assertThat(putDueDate(2, "{\"dueDate\": \"2026-12-24\"}")).hasStatusOk();
		var json = assertThat(mvc.get().uri("/api/cards/2")).bodyJson();
		json.extractingPath("$.dueDate").isEqualTo("2026-12-24");
		json.extractingPath("$.title").isEqualTo("a1");
		json.extractingPath("$.description").isEqualTo("説明");
		json.extractingPath("$.position").isEqualTo(1);
		json.extractingPath("$.label.id").isEqualTo(1);
	}

	@Test
	void nullRemovesDueDate() {
		assertThat(putDueDate(2, "{\"dueDate\": null}")).hasStatusOk();
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson().extractingPath("$.dueDate").isNull();
	}

	@Test
	void invalidDueDateReturns400AndIsNotChanged() {
		// 項目がない依頼で、期限が消えないことも確認する
		var bodies = List.of("{}", "{\"dueDate\": \"2026-02-30\"}", "{\"dueDate\": \"明日\"}");
		for (String body : bodies) {
			assertThat(putDueDate(2, body)).hasStatus(400);
		}
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson()
			.extractingPath("$.dueDate").isEqualTo("2026-01-31");
	}

	@Test
	void updatingDueDateOfUnknownCardReturns404() {
		assertThat(putDueDate(9999, "{\"dueDate\": null}")).hasStatus(404);
	}

	private MockMvcTester.MockMvcRequestBuilder putDueDate(long id, String body) {
		return mvc.put().uri("/api/cards/{id}/due-date", id)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	@Test
	void descriptionIsSavedWithLineBreaksAndOtherValuesAreKept() {
		assertThat(putDescription(2, "{\"description\": \"1行目\\n2行目\"}")).hasStatusOk();
		var json = assertThat(mvc.get().uri("/api/cards/2")).bodyJson();
		json.extractingPath("$.description").isEqualTo("1行目\n2行目");
		json.extractingPath("$.title").isEqualTo("a1");
		json.extractingPath("$.dueDate").isEqualTo("2026-01-31");
		json.extractingPath("$.position").isEqualTo(1);
		json.extractingPath("$.label.id").isEqualTo(1);
	}

	@Test
	void blankOrNullRemovesDescription() {
		var bodies = List.of("{\"description\": null}", "{\"description\": \"\"}",
				"{\"description\": \" 　\\n \"}");
		for (String body : bodies) {
			jdbc.execute("UPDATE cards SET description = '説明' WHERE id = 2");
			assertThat(putDescription(2, body)).hasStatusOk();
			assertThat(mvc.get().uri("/api/cards/2")).bodyJson().extractingPath("$.description").isNull();
		}
	}

	@Test
	void descriptionOf1000CharactersIsAccepted() {
		assertThat(putDescription(2, "{\"description\": \"" + "あ".repeat(1000) + "\"}")).hasStatusOk();
	}

	@Test
	void invalidDescriptionReturns400AndIsNotChanged() {
		var bodies = List.of("{}", "{\"description\": \"" + "a".repeat(1001) + "\"}");
		for (String body : bodies) {
			assertThat(putDescription(2, body)).hasStatus(400);
		}
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson().extractingPath("$.description").isEqualTo("説明");
	}

	@Test
	void updatingDescriptionOfUnknownCardReturns404() {
		assertThat(putDescription(9999, "{\"description\": null}")).hasStatus(404);
	}

	private MockMvcTester.MockMvcRequestBuilder putDescription(long id, String body) {
		return mvc.put().uri("/api/cards/{id}/description", id)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	@Test
	void labelIsAddedOnceEvenIfRequestedTwice() {
		assertThat(mvc.put().uri("/api/cards/1/labels/2")).hasStatusOk();
		assertThat(mvc.put().uri("/api/cards/1/labels/2")).hasStatusOk();
		var json = assertThat(mvc.get().uri("/api/cards/1")).bodyJson();
		json.extractingPath("$.label.name").isEqualTo("青");
		json.extractingPath("$.title").isEqualTo("a2");
	}

	@Test
	void addingAnotherLabelReplacesTheCurrentOne() {
		assertThat(mvc.put().uri("/api/cards/2/labels/2")).hasStatusOk();
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson()
			.extractingPath("$.label.name").isEqualTo("青");
		assertThat(mvc.get().uri("/api/labels")).bodyJson().extractingPath("$.length()").isEqualTo(2);
	}

	@Test
	void removingLabelKeepsTheLabelItself() {
		// 付いていないラベルを指定しても、付いているラベルは外れない
		assertThat(mvc.delete().uri("/api/cards/2/labels/2")).hasStatusOk();
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson().extractingPath("$.label.id").isEqualTo(1);
		assertThat(mvc.delete().uri("/api/cards/2/labels/1")).hasStatusOk();
		// 付いていないラベルを外しても、失敗にしない
		assertThat(mvc.delete().uri("/api/cards/2/labels/1")).hasStatusOk();
		assertThat(mvc.get().uri("/api/cards/2")).bodyJson()
			.extractingPath("$.label").isNull();
		assertThat(mvc.get().uri("/api/labels")).bodyJson().extractingPath("$.length()").isEqualTo(2);
	}

	@Test
	void unknownCardOrLabelReturns404() {
		assertThat(mvc.put().uri("/api/cards/9999/labels/1")).hasStatus(404);
		assertThat(mvc.put().uri("/api/cards/1/labels/9999")).hasStatus(404);
		assertThat(mvc.delete().uri("/api/cards/9999/labels/1")).hasStatus(404);
		assertThat(mvc.delete().uri("/api/cards/1/labels/9999")).hasStatus(404);
	}

	@Test
	void listNameIsStrippedAndSavedWithoutChangingOrderOrCards() {
		assertThat(patchList(2, "{\"name\": \"  　今週　 \"}")).hasStatusOk().bodyJson()
			.extractingPath("$.name").isEqualTo("今週");
		var json = assertThat(mvc.get().uri("/api/board")).bodyJson();
		json.extractingPath("$.lists[*].name").isEqualTo(List.of("今週", "B", "Empty"));
		json.extractingPath("$.lists[0].cards[*].title").isEqualTo(List.of("a1", "a2"));
	}

	@Test
	void listNameCanBe50Characters() {
		assertThat(patchList(2, "{\"name\": \"" + "あ".repeat(50) + "\"}")).hasStatusOk();
	}

	@Test
	void invalidListNameReturns400AndKeepsName() {
		for (String body : new String[] { "{}", "{\"name\": null}", "{\"name\": \" 　 \"}",
				"{\"name\": \"" + "a".repeat(51) + "\"}" }) {
			assertThat(patchList(2, body)).hasStatus(400);
		}
		assertThat(mvc.get().uri("/api/board")).bodyJson().extractingPath("$.lists[0].name").isEqualTo("A");
	}

	@Test
	void updatingUnknownListReturns404() {
		assertThat(patchList(9999, "{\"name\": \"x\"}")).hasStatus(404);
	}

	private MockMvcTester.MockMvcRequestBuilder patchList(long id, String body) {
		return mvc.patch().uri("/api/lists/{id}", id)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	// 初期状態: A(id=2) は a1, a2 の順、B(id=1) は b1、Empty(id=3) は空
	@Test
	void movedCardIsInsertedAndBothListsAreRenumbered() {
		assertThat(moveCard(2, "{\"listId\": 1, \"position\": 1}")).hasStatusOk();
		assertThat(positions()).containsExactly("1:a1=1", "1:b1=2", "2:a2=1");
		// 置き場所のほかは変わらない
		var json = assertThat(mvc.get().uri("/api/cards/2")).bodyJson();
		json.extractingPath("$.description").isEqualTo("説明");
		json.extractingPath("$.label.id").isEqualTo(1);
	}

	@Test
	void cardCanBeReorderedWithinSameList() {
		assertThat(moveCard(2, "{\"listId\": 2, \"position\": 2}")).hasStatusOk();
		assertThat(positions()).containsExactly("1:b1=1", "2:a2=1", "2:a1=2");
	}

	@Test
	void cardCanBeMovedToEmptyListAndTooLargePositionMeansEnd() {
		assertThat(moveCard(2, "{\"listId\": 3, \"position\": 99}")).hasStatusOk().bodyJson()
			.extractingPath("$.position").isEqualTo(1);
		assertThat(positions()).containsExactly("1:b1=1", "2:a2=1", "3:a1=1");
	}

	@Test
	void invalidOrUnknownMoveChangesNothing() {
		for (String body : new String[] { "{}", "{\"listId\": 1}", "{\"position\": 1}",
				"{\"listId\": 1, \"position\": 0}" }) {
			assertThat(moveCard(2, body)).hasStatus(400);
		}
		assertThat(moveCard(9999, "{\"listId\": 1, \"position\": 1}")).hasStatus(404);
		assertThat(moveCard(2, "{\"listId\": 9999, \"position\": 1}")).hasStatus(404);
		assertThat(positions()).containsExactly("1:b1=1", "2:a1=1", "2:a2=2");
	}

	@Test
	void failureInTheMiddleOfMoveChangesNothing() {
		// a2 を書き換えようとしたら失敗する仕掛けを、データベースに一時的に入れる
		jdbc.execute("""
				CREATE FUNCTION fail_update() RETURNS trigger LANGUAGE plpgsql
				AS $$ BEGIN RAISE EXCEPTION 'test failure'; END $$""");
		jdbc.execute("""
				CREATE TRIGGER fail_a2 BEFORE UPDATE ON cards FOR EACH ROW
				WHEN (OLD.title = 'a2') EXECUTE FUNCTION fail_update()""");
		try {
			assertThat(moveCard(3, "{\"listId\": 2, \"position\": 1}")).hasFailed();
		}
		finally {
			jdbc.execute("DROP TRIGGER fail_a2 ON cards");
			jdbc.execute("DROP FUNCTION fail_update");
		}
		assertThat(positions()).containsExactly("1:b1=1", "2:a1=1", "2:a2=2");
	}

	@Test
	void cardsAreSortedByDueDateWithoutDateLastAndTiesKeepOrder() {
		// 上から a1(2026-01-31), a2(なし), a3(2025-12-01), a4(なし), a5(2026-01-31)
		jdbc.execute("""
				INSERT INTO cards (list_id, title, due_date, position) VALUES
				(2, 'a3', DATE '2025-12-01', 3), (2, 'a4', NULL, 4), (2, 'a5', DATE '2026-01-31', 5)""");
		assertThat(sortCards(2, "{\"by\": \"dueDate\"}")).hasStatus(204);
		// ほかのリストの b1 は変わらない
		assertThat(positions()).containsExactly("1:b1=1", "2:a3=1", "2:a1=2", "2:a5=3", "2:a2=4", "2:a4=5");
	}

	@Test
	void cardsAreSortedByPriorityWithoutLabelLastAndTiesKeepOrder() {
		jdbc.execute("INSERT INTO labels (name, color) VALUES ('黄', 'yellow')");
		// 上から a1(赤), a2(なし), a3(青), a4(黄), a5(赤)。先頭に来るはずの赤を、後ろの方に置く
		jdbc.execute("""
				INSERT INTO cards (list_id, title, position, label_id) VALUES
				(2, 'a3', 3, 2), (2, 'a4', 4, 3), (2, 'a5', 5, 1)""");
		assertThat(sortCards(2, "{\"by\": \"priority\"}")).hasStatus(204);
		assertThat(positions()).containsExactly("1:b1=1", "2:a1=1", "2:a5=2", "2:a4=3", "2:a3=4", "2:a2=5");
	}

	@Test
	void emptyListCanBeSorted() {
		assertThat(sortCards(3, "{\"by\": \"priority\"}")).hasStatus(204);
	}

	@Test
	void invalidOrUnknownSortChangesNothing() {
		for (String body : new String[] { "{}", "{\"by\": null}", "{\"by\": \"title\"}" }) {
			assertThat(sortCards(2, body)).hasStatus(400);
		}
		assertThat(sortCards(9999, "{\"by\": \"priority\"}")).hasStatus(404);
		assertThat(positions()).containsExactly("1:b1=1", "2:a1=1", "2:a2=2");
	}

	private MockMvcTester.MockMvcRequestBuilder sortCards(long listId, String body) {
		return mvc.put().uri("/api/lists/{listId}/card-order", listId)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	private MockMvcTester.MockMvcRequestBuilder moveCard(long id, String body) {
		return mvc.put().uri("/api/cards/{id}/position", id)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	/** 「list_id:タイトル=position」を、リスト・順番の順に並べたもの */
	private List<String> positions() {
		return jdbc.queryForList(
				"SELECT list_id || ':' || title || '=' || position FROM cards ORDER BY list_id, position",
				String.class);
	}

	@Test
	void completedCardIsRemovedAndCounted() {
		// id 2 は a1。完了すると、a2 が1番になる
		assertThat(mvc.post().uri("/api/cards/2/complete")).hasStatusOk().bodyJson()
			.extractingPath("$.totalCompleted").isEqualTo(1);
		assertThat(mvc.post().uri("/api/cards/3/complete")).hasStatusOk().bodyJson()
			.extractingPath("$.totalCompleted").isEqualTo(2);
		var json = assertThat(mvc.get().uri("/api/board")).bodyJson();
		json.extractingPath("$.lists[0].cards[*].title").isEqualTo(List.of("a2"));
		json.extractingPath("$.lists[0].cards[0].position").isEqualTo(1);
	}

	@Test
	void unknownOrDeletedCardIsNotCounted() {
		assertThat(mvc.delete().uri("/api/cards/2")).hasStatus(204);
		assertThat(mvc.post().uri("/api/cards/2/complete")).hasStatus(404);
		assertThat(jdbc.queryForObject("SELECT count(*) FROM completions", Integer.class)).isZero();
	}

	@Test
	void deletedCardIsRemovedAndRestAreRenumbered() {
		assertThat(mvc.delete().uri("/api/cards/2")).hasStatus(204);
		assertThat(positions()).containsExactly("1:b1=1", "2:a2=1");
		assertThat(mvc.get().uri("/api/cards/2")).hasStatus(404);
		// カードを消しても、ラベル自体は残る
		assertThat(mvc.get().uri("/api/labels")).bodyJson().extractingPath("$.length()").isEqualTo(2);
	}

	@Test
	void deletingUnknownCardReturns404AndChangesNothing() {
		assertThat(mvc.delete().uri("/api/cards/9999")).hasStatus(404);
		assertThat(positions()).containsExactly("1:b1=1", "2:a1=1", "2:a2=2");
	}

	@Test
	void failureInTheMiddleOfDeleteChangesNothing() {
		// 削除の後の番号の付け直しで失敗させる
		jdbc.execute("""
				CREATE FUNCTION fail_renumber() RETURNS trigger LANGUAGE plpgsql
				AS $$ BEGIN RAISE EXCEPTION 'test failure'; END $$""");
		jdbc.execute("""
				CREATE TRIGGER fail_a2_renumber BEFORE UPDATE ON cards FOR EACH ROW
				WHEN (OLD.title = 'a2') EXECUTE FUNCTION fail_renumber()""");
		try {
			assertThat(mvc.delete().uri("/api/cards/2")).hasFailed();
		}
		finally {
			jdbc.execute("DROP TRIGGER fail_a2_renumber ON cards");
			jdbc.execute("DROP FUNCTION fail_renumber");
		}
		assertThat(positions()).containsExactly("1:b1=1", "2:a1=1", "2:a2=2");
	}

	@Test
	void deletedListIsRemovedWithItsCardsAndRestAreRenumbered() {
		assertThat(mvc.delete().uri("/api/lists/2")).hasStatus(204);
		assertThat(listPositions()).containsExactly("B=1", "Empty=2");
		// 中のカードは消え、ほかのリストのカードとラベル自体は残る
		assertThat(positions()).containsExactly("1:b1=1");
		assertThat(mvc.get().uri("/api/labels")).bodyJson().extractingPath("$.length()").isEqualTo(2);
	}

	@Test
	void allListsCanBeDeleted() {
		for (long id = 1; id <= 3; id++) {
			assertThat(mvc.delete().uri("/api/lists/{id}", id)).hasStatus(204);
		}
		assertThat(mvc.get().uri("/api/board")).bodyJson().extractingPath("$.lists").isEqualTo(List.of());
	}

	@Test
	void deletingUnknownListReturns404AndChangesNothing() {
		assertThat(mvc.delete().uri("/api/lists/9999")).hasStatus(404);
		assertThat(listPositions()).containsExactly("A=1", "B=2", "Empty=3");
		assertThat(countCards()).isEqualTo(3);
	}

	@Test
	void failureInTheMiddleOfListDeleteChangesNothing() {
		// 削除の後の番号の付け直しで失敗させる
		jdbc.execute("""
				CREATE FUNCTION fail_list_renumber() RETURNS trigger LANGUAGE plpgsql
				AS $$ BEGIN RAISE EXCEPTION 'test failure'; END $$""");
		jdbc.execute("""
				CREATE TRIGGER fail_b_renumber BEFORE UPDATE ON lists FOR EACH ROW
				WHEN (OLD.name = 'B') EXECUTE FUNCTION fail_list_renumber()""");
		try {
			assertThat(mvc.delete().uri("/api/lists/2")).hasFailed();
		}
		finally {
			jdbc.execute("DROP TRIGGER fail_b_renumber ON lists");
			jdbc.execute("DROP FUNCTION fail_list_renumber");
		}
		assertThat(listPositions()).containsExactly("A=1", "B=2", "Empty=3");
		assertThat(countCards()).isEqualTo(3);
	}

	// 初期状態は左から A(id=2), B(id=1), Empty(id=3)
	@Test
	void movedListIsInsertedAndAllListsAreRenumberedWithoutChangingCards() {
		var cardsBefore = positions();
		assertThat(moveList(3, "{\"position\": 1}")).hasStatusOk();
		assertThat(listPositions()).containsExactly("Empty=1", "A=2", "B=3");
		assertThat(positions()).isEqualTo(cardsBefore);
	}

	@Test
	void tooLargeListPositionMeansRightEnd() {
		assertThat(moveList(2, "{\"position\": 99}")).hasStatusOk().bodyJson()
			.extractingPath("$.position").isEqualTo(3);
		assertThat(listPositions()).containsExactly("B=1", "Empty=2", "A=3");
	}

	@Test
	void invalidOrUnknownListMoveChangesNothing() {
		for (String body : new String[] { "{}", "{\"position\": null}", "{\"position\": 0}" }) {
			assertThat(moveList(3, body)).hasStatus(400);
		}
		assertThat(moveList(9999, "{\"position\": 1}")).hasStatus(404);
		assertThat(listPositions()).containsExactly("A=1", "B=2", "Empty=3");
	}

	@Test
	void failureInTheMiddleOfListMoveChangesNothing() {
		jdbc.execute("""
				CREATE FUNCTION fail_list_update() RETURNS trigger LANGUAGE plpgsql
				AS $$ BEGIN RAISE EXCEPTION 'test failure'; END $$""");
		jdbc.execute("""
				CREATE TRIGGER fail_b BEFORE UPDATE ON lists FOR EACH ROW
				WHEN (OLD.name = 'B') EXECUTE FUNCTION fail_list_update()""");
		try {
			assertThat(moveList(3, "{\"position\": 1}")).hasFailed();
		}
		finally {
			jdbc.execute("DROP TRIGGER fail_b ON lists");
			jdbc.execute("DROP FUNCTION fail_list_update");
		}
		assertThat(listPositions()).containsExactly("A=1", "B=2", "Empty=3");
	}

	@Test
	void createdListIsAddedToRightEnd() {
		var json = assertThat(postList("{\"name\": \"　new \"}")).hasStatus(201).bodyJson();
		json.extractingPath("$.name").isEqualTo("new");
		json.extractingPath("$.position").isEqualTo(4);
		json.extractingPath("$.cards").isEqualTo(List.of());
		assertThat(mvc.get().uri("/api/board")).bodyJson()
			.extractingPath("$.lists[*].name")
			.isEqualTo(List.of("A", "B", "Empty", "new"));
	}

	@Test
	void firstListGetsPositionOne() {
		jdbc.execute("TRUNCATE cards, lists CASCADE");
		assertThat(postList("{\"name\": \"new\"}")).hasStatus(201).bodyJson()
			.extractingPath("$.position")
			.isEqualTo(1);
	}

	@Test
	void invalidListNameIsRejected() {
		String tooLong = "{\"name\": \"" + "a".repeat(51) + "\"}";
		for (String body : new String[] { "{}", "{\"name\": \"  \"}", tooLong }) {
			assertThat(postList(body)).hasStatus(400);
		}
		assertThat(listPositions()).containsExactly("A=1", "B=2", "Empty=3");
	}

	private MockMvcTester.MockMvcRequestBuilder postList(String body) {
		return mvc.post().uri("/api/lists").contentType(MediaType.APPLICATION_JSON).content(body);
	}

	private MockMvcTester.MockMvcRequestBuilder moveList(long id, String body) {
		return mvc.put().uri("/api/lists/{id}/position", id)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	private List<String> listPositions() {
		return jdbc.queryForList("SELECT name || '=' || position FROM lists ORDER BY position", String.class);
	}

	private MockMvcTester.MockMvcRequestBuilder patchCard(long id, String body) {
		return mvc.patch().uri("/api/cards/{id}", id)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	private MockMvcTester.MockMvcRequestBuilder postCard(long listId, String body) {
		return mvc.post().uri("/api/lists/{listId}/cards", listId)
			.contentType(MediaType.APPLICATION_JSON)
			.content(body);
	}

	private Integer countCards() {
		return jdbc.queryForObject("SELECT COUNT(*) FROM cards", Integer.class);
	}

}
