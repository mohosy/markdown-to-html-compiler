#include "parser.hpp"
#include <algorithm>
#include <sstream>

namespace md {

static const Token EOF_TOKEN = {TokenType::END_OF_INPUT, "", 0, 0};

Parser::Parser(const std::vector<Token>& tokens) : tokens_(tokens) {}

const Token& Parser::peek() const {
    if (pos_ >= tokens_.size()) return EOF_TOKEN;
    return tokens_[pos_];
}

const Token& Parser::peek_ahead(size_t offset) const {
    size_t idx = pos_ + offset;
    if (idx >= tokens_.size()) return EOF_TOKEN;
    return tokens_[idx];
}

const Token& Parser::advance() {
    if (pos_ < tokens_.size()) return tokens_[pos_++];
    return EOF_TOKEN;
}

bool Parser::at_end() const {
    return pos_ >= tokens_.size() || tokens_[pos_].type == TokenType::END_OF_INPUT;
}

bool Parser::check(TokenType t) const {
    return !at_end() && peek().type == t;
}

bool Parser::match(TokenType t) {
    if (check(t)) { advance(); return true; }
    return false;
}

void Parser::skip_spaces() {
    while (check(TokenType::SPACE) || check(TokenType::TAB)) advance();
}

std::string Parser::collect_line_text() {
    std::string result;
    while (!at_end() && peek().type != TokenType::NEWLINE &&
           peek().type != TokenType::BLANK_LINE) {
        result += advance().value;
    }
    return result;
}

std::string Parser::collect_until_newline() {
    return collect_line_text();
}

NodePtr Parser::parse() {
    auto doc = std::make_shared<Node>(NodeType::DOCUMENT);
    while (!at_end()) {
        // Skip blank lines between blocks
        while (match(TokenType::BLANK_LINE) || match(TokenType::NEWLINE)) {}
        if (at_end()) break;
        auto block = parse_block();
        if (block) doc->children.push_back(block);
    }
    return doc;
}

NodePtr Parser::parse_block() {
    skip_spaces();
    if (at_end()) return nullptr;

    if (is_code_block_start()) return parse_code_block();
    if (is_heading_start()) return parse_heading();
    if (is_horizontal_rule()) return parse_horizontal_rule();
    if (is_blockquote_start()) return parse_blockquote();
    if (is_unordered_list_start()) return parse_unordered_list();
    if (is_ordered_list_start()) return parse_ordered_list();
    return parse_paragraph();
}

bool Parser::is_heading_start() const {
    if (!check(TokenType::HASH)) return false;
    int count = 0;
    size_t i = pos_;
    while (i < tokens_.size() && tokens_[i].type == TokenType::HASH) {
        count++;
        i++;
    }
    return count >= 1 && count <= 6 &&
           i < tokens_.size() && tokens_[i].type == TokenType::SPACE;
}

bool Parser::is_code_block_start() const {
    return pos_ + 2 < tokens_.size() &&
           tokens_[pos_].type == TokenType::BACKTICK &&
           tokens_[pos_ + 1].type == TokenType::BACKTICK &&
           tokens_[pos_ + 2].type == TokenType::BACKTICK;
}

bool Parser::is_horizontal_rule() const {
    // Three or more -, *, or _ on a line by themselves
    size_t i = pos_;
    // skip leading spaces
    while (i < tokens_.size() && tokens_[i].type == TokenType::SPACE) i++;
    TokenType marker = TokenType::END_OF_INPUT;
    int count = 0;
    while (i < tokens_.size() &&
           tokens_[i].type != TokenType::NEWLINE &&
           tokens_[i].type != TokenType::BLANK_LINE &&
           tokens_[i].type != TokenType::END_OF_INPUT) {
        if (tokens_[i].type == TokenType::SPACE) { i++; continue; }
        if (marker == TokenType::END_OF_INPUT) {
            if (tokens_[i].type == TokenType::DASH ||
                tokens_[i].type == TokenType::ASTERISK ||
                tokens_[i].type == TokenType::UNDERSCORE) {
                marker = tokens_[i].type;
                count = 1;
            } else {
                return false;
            }
        } else if (tokens_[i].type == marker) {
            count++;
        } else {
            return false;
        }
        i++;
    }
    return count >= 3;
}

bool Parser::is_unordered_list_start() const {
    size_t i = pos_;
    while (i < tokens_.size() && tokens_[i].type == TokenType::SPACE) i++;
    if (i >= tokens_.size()) return false;
    bool is_marker = tokens_[i].type == TokenType::DASH ||
                     tokens_[i].type == TokenType::ASTERISK ||
                     tokens_[i].type == TokenType::PLUS;
    return is_marker && i + 1 < tokens_.size() &&
           tokens_[i + 1].type == TokenType::SPACE;
}

bool Parser::is_ordered_list_start() const {
    size_t i = pos_;
    while (i < tokens_.size() && tokens_[i].type == TokenType::SPACE) i++;
    if (i >= tokens_.size() || tokens_[i].type != TokenType::DIGIT) return false;
    i++;
    while (i < tokens_.size() && tokens_[i].type == TokenType::DIGIT) i++;
    return i + 1 < tokens_.size() &&
           tokens_[i].type == TokenType::DOT &&
           tokens_[i + 1].type == TokenType::SPACE;
}

bool Parser::is_blockquote_start() const {
    size_t i = pos_;
    while (i < tokens_.size() && tokens_[i].type == TokenType::SPACE) i++;
    return i < tokens_.size() && tokens_[i].type == TokenType::GT;
}

NodePtr Parser::parse_heading() {
    int level = 0;
    while (check(TokenType::HASH)) { advance(); level++; }
    skip_spaces();
    std::string text = collect_line_text();
    // Remove trailing # and spaces
    while (!text.empty() && text.back() == '#') text.pop_back();
    while (!text.empty() && text.back() == ' ') text.pop_back();

    auto heading = std::make_shared<Node>(NodeType::HEADING);
    heading->level = level;
    parse_inline(heading, text);
    if (check(TokenType::NEWLINE) || check(TokenType::BLANK_LINE)) advance();
    return heading;
}

NodePtr Parser::parse_code_block() {
    // Consume ```
    advance(); advance(); advance();
    // Language hint
    std::string lang;
    while (!at_end() && peek().type != TokenType::NEWLINE &&
           peek().type != TokenType::BLANK_LINE) {
        lang += advance().value;
    }
    if (check(TokenType::NEWLINE)) advance();

    // Collect code lines until closing ```
    std::string code;
    while (!at_end()) {
        if (peek().type == TokenType::BACKTICK &&
            pos_ + 2 < tokens_.size() &&
            tokens_[pos_ + 1].type == TokenType::BACKTICK &&
            tokens_[pos_ + 2].type == TokenType::BACKTICK) {
            advance(); advance(); advance();
            if (check(TokenType::NEWLINE) || check(TokenType::BLANK_LINE)) advance();
            break;
        }
        code += advance().value;
    }
    // Remove trailing newline from code
    if (!code.empty() && code.back() == '\n') code.pop_back();

    auto node = std::make_shared<Node>(NodeType::CODE_BLOCK);
    node->text = code;
    // trim whitespace from lang
    while (!lang.empty() && lang.front() == ' ') lang.erase(lang.begin());
    while (!lang.empty() && lang.back() == ' ') lang.pop_back();
    node->language = lang;
    return node;
}

NodePtr Parser::parse_blockquote() {
    auto bq = std::make_shared<Node>(NodeType::BLOCKQUOTE);
    while (!at_end() && is_blockquote_start()) {
        skip_spaces();
        advance(); // >
        if (check(TokenType::SPACE)) advance();
        std::string line = collect_line_text();
        auto para = std::make_shared<Node>(NodeType::PARAGRAPH);
        parse_inline(para, line);
        bq->children.push_back(para);
        if (check(TokenType::NEWLINE)) advance();
    }
    return bq;
}

NodePtr Parser::parse_horizontal_rule() {
    collect_line_text(); // consume the line
    if (check(TokenType::NEWLINE) || check(TokenType::BLANK_LINE)) advance();
    return std::make_shared<Node>(NodeType::HORIZONTAL_RULE);
}

NodePtr Parser::parse_unordered_list() {
    auto list = std::make_shared<Node>(NodeType::UNORDERED_LIST);
    while (!at_end() && is_unordered_list_start()) {
        skip_spaces();
        advance(); // - * +
        skip_spaces();
        std::string text = collect_line_text();
        auto item = std::make_shared<Node>(NodeType::LIST_ITEM);
        parse_inline(item, text);
        list->children.push_back(item);
        if (check(TokenType::NEWLINE)) advance();
    }
    return list;
}

NodePtr Parser::parse_ordered_list() {
    auto list = std::make_shared<Node>(NodeType::ORDERED_LIST);
    while (!at_end() && is_ordered_list_start()) {
        skip_spaces();
        while (check(TokenType::DIGIT)) advance();
        advance(); // .
        skip_spaces();
        std::string text = collect_line_text();
        auto item = std::make_shared<Node>(NodeType::LIST_ITEM);
        parse_inline(item, text);
        list->children.push_back(item);
        if (check(TokenType::NEWLINE)) advance();
    }
    return list;
}

bool Parser::is_table_separator(const std::string& line) const {
    // Must contain only |, -, :, and spaces
    bool has_dash = false;
    for (char c : line) {
        if (c == '-') has_dash = true;
        else if (c != '|' && c != ':' && c != ' ') return false;
    }
    return has_dash;
}

NodePtr Parser::parse_table(const std::string& first_line) {
    auto table = std::make_shared<Node>(NodeType::TABLE);

    // Helper to split a pipe-delimited line into cells
    auto split_cells = [](const std::string& line) -> std::vector<std::string> {
        std::vector<std::string> cells;
        std::string cell;
        size_t start = 0;
        if (!line.empty() && line[0] == '|') start = 1;
        size_t end = line.size();
        if (end > 0 && line[end - 1] == '|') end--;
        for (size_t i = start; i < end; i++) {
            if (line[i] == '|') {
                // trim
                size_t a = 0, b = cell.size();
                while (a < b && cell[a] == ' ') a++;
                while (b > a && cell[b - 1] == ' ') b--;
                cells.push_back(cell.substr(a, b - a));
                cell.clear();
            } else {
                cell += line[i];
            }
        }
        size_t a = 0, b = cell.size();
        while (a < b && cell[a] == ' ') a++;
        while (b > a && cell[b - 1] == ' ') b--;
        cells.push_back(cell.substr(a, b - a));
        return cells;
    };

    // Parse alignments from separator
    auto parse_alignments = [](const std::vector<std::string>& cells) {
        std::vector<std::string> aligns;
        for (const auto& c : cells) {
            bool left = !c.empty() && c.front() == ':';
            bool right = !c.empty() && c.back() == ':';
            if (left && right) aligns.push_back("center");
            else if (right) aligns.push_back("right");
            else if (left) aligns.push_back("left");
            else aligns.push_back("");
        }
        return aligns;
    };

    // Header row
    auto header_cells = split_cells(first_line);
    // Separator line (already consumed by caller? No, we need to read it)
    std::string sep_line = collect_line_text();
    if (check(TokenType::NEWLINE)) advance();
    auto sep_cells = split_cells(sep_line);
    auto alignments = parse_alignments(sep_cells);

    auto header_row = std::make_shared<Node>(NodeType::TABLE_ROW);
    header_row->header = true;
    header_row->alignments = alignments;
    for (const auto& cell_text : header_cells) {
        auto cell = std::make_shared<Node>(NodeType::TABLE_CELL);
        parse_inline(cell, cell_text);
        header_row->children.push_back(cell);
    }
    table->children.push_back(header_row);

    // Data rows
    while (!at_end() && peek().type != TokenType::BLANK_LINE &&
           peek().type != TokenType::END_OF_INPUT) {
        // Check if line contains a pipe
        size_t save = pos_;
        std::string line = collect_line_text();
        if (line.find('|') == std::string::npos) {
            pos_ = save;
            break;
        }
        auto row_cells = split_cells(line);
        auto data_row = std::make_shared<Node>(NodeType::TABLE_ROW);
        data_row->alignments = alignments;
        for (const auto& cell_text : row_cells) {
            auto cell = std::make_shared<Node>(NodeType::TABLE_CELL);
            parse_inline(cell, cell_text);
            data_row->children.push_back(cell);
        }
        table->children.push_back(data_row);
        if (check(TokenType::NEWLINE)) advance();
    }
    return table;
}

NodePtr Parser::parse_paragraph() {
    std::string text = collect_line_text();
    if (check(TokenType::NEWLINE)) {
        advance();
        // Check if next line is a table separator
        size_t save = pos_;
        std::string next_line;
        // peek at next line without consuming
        size_t tmp = pos_;
        while (tmp < tokens_.size() &&
               tokens_[tmp].type != TokenType::NEWLINE &&
               tokens_[tmp].type != TokenType::BLANK_LINE &&
               tokens_[tmp].type != TokenType::END_OF_INPUT) {
            next_line += tokens_[tmp].value;
            tmp++;
        }
        if (is_table_separator(next_line) && text.find('|') != std::string::npos) {
            return parse_table(text);
        }
    }

    auto para = std::make_shared<Node>(NodeType::PARAGRAPH);
    parse_inline(para, text);
    return para;
}

// --- Inline parsing ---

void Parser::parse_inline(NodePtr parent, const std::string& text) {
    size_t pos = 0;
    parse_inline_recursive(parent, text, pos);
}

void Parser::parse_inline_recursive(NodePtr parent, const std::string& text, size_t& pos) {
    std::string buf;
    auto flush_text = [&]() {
        if (!buf.empty()) {
            auto t = std::make_shared<Node>(NodeType::TEXT);
            t->text = buf;
            parent->children.push_back(t);
            buf.clear();
        }
    };

    while (pos < text.size()) {
        char c = text[pos];

        // Bold+Italic: ***text*** or ___text___
        if ((c == '*' || c == '_') && pos + 2 < text.size() &&
            text[pos + 1] == c && text[pos + 2] == c) {
            size_t end = text.find(std::string(3, c), pos + 3);
            if (end != std::string::npos) {
                flush_text();
                auto node = std::make_shared<Node>(NodeType::BOLD_ITALIC);
                size_t inner_pos = 0;
                std::string inner = text.substr(pos + 3, end - pos - 3);
                parse_inline_recursive(node, inner, inner_pos);
                parent->children.push_back(node);
                pos = end + 3;
                continue;
            }
        }

        // Bold: **text** or __text__
        if ((c == '*' || c == '_') && pos + 1 < text.size() && text[pos + 1] == c) {
            size_t end = text.find(std::string(2, c), pos + 2);
            if (end != std::string::npos) {
                flush_text();
                auto node = std::make_shared<Node>(NodeType::BOLD);
                size_t inner_pos = 0;
                std::string inner = text.substr(pos + 2, end - pos - 2);
                parse_inline_recursive(node, inner, inner_pos);
                parent->children.push_back(node);
                pos = end + 2;
                continue;
            }
        }

        // Italic: *text* or _text_
        if (c == '*' || c == '_') {
            size_t end = text.find(c, pos + 1);
            if (end != std::string::npos && end > pos + 1) {
                flush_text();
                auto node = std::make_shared<Node>(NodeType::ITALIC);
                size_t inner_pos = 0;
                std::string inner = text.substr(pos + 1, end - pos - 1);
                parse_inline_recursive(node, inner, inner_pos);
                parent->children.push_back(node);
                pos = end + 1;
                continue;
            }
        }

        // Strikethrough: ~~text~~
        if (c == '~' && pos + 1 < text.size() && text[pos + 1] == '~') {
            size_t end = text.find("~~", pos + 2);
            if (end != std::string::npos) {
                flush_text();
                auto node = std::make_shared<Node>(NodeType::STRIKETHROUGH);
                size_t inner_pos = 0;
                std::string inner = text.substr(pos + 2, end - pos - 2);
                parse_inline_recursive(node, inner, inner_pos);
                parent->children.push_back(node);
                pos = end + 2;
                continue;
            }
        }

        // Code span: `code`
        if (c == '`') {
            size_t end = text.find('`', pos + 1);
            if (end != std::string::npos) {
                flush_text();
                auto node = std::make_shared<Node>(NodeType::CODE_SPAN);
                node->text = text.substr(pos + 1, end - pos - 1);
                parent->children.push_back(node);
                pos = end + 1;
                continue;
            }
        }

        // Image: ![alt](url)
        if (c == '!' && pos + 1 < text.size() && text[pos + 1] == '[') {
            size_t rb = text.find(']', pos + 2);
            if (rb != std::string::npos && rb + 1 < text.size() && text[rb + 1] == '(') {
                size_t rp = text.find(')', rb + 2);
                if (rp != std::string::npos) {
                    flush_text();
                    auto node = std::make_shared<Node>(NodeType::IMAGE);
                    node->alt = text.substr(pos + 2, rb - pos - 2);
                    node->url = text.substr(rb + 2, rp - rb - 2);
                    parent->children.push_back(node);
                    pos = rp + 1;
                    continue;
                }
            }
        }

        // Link: [text](url)
        if (c == '[') {
            size_t rb = text.find(']', pos + 1);
            if (rb != std::string::npos && rb + 1 < text.size() && text[rb + 1] == '(') {
                size_t rp = text.find(')', rb + 2);
                if (rp != std::string::npos) {
                    flush_text();
                    auto node = std::make_shared<Node>(NodeType::LINK);
                    node->url = text.substr(rb + 2, rp - rb - 2);
                    size_t inner_pos = 0;
                    std::string inner = text.substr(pos + 1, rb - pos - 1);
                    parse_inline_recursive(node, inner, inner_pos);
                    parent->children.push_back(node);
                    pos = rp + 1;
                    continue;
                }
            }
        }

        buf += c;
        pos++;
    }
    flush_text();
}

} // namespace md
